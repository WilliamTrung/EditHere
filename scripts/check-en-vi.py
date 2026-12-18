#!/usr/bin/env python3
"""EN/VI translation and CJK policy checks (P-006)."""
from __future__ import annotations

import argparse
import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

CJK_RE = re.compile(r"[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]")
PLACEHOLDER_RE = re.compile(r"%[Ln\d]+|<[^>]+>")
VI_DIACRITIC_RE = re.compile(
    r"[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]"
)
BRAND_TOKENS = frozenset(
    {
        "edithere",
        "json",
        "mcp",
        "ocr",
        "url",
        "png",
        "svg",
        "api",
        "http",
        "https",
        "qt",
        "github",
    }
)


INVISIBLE_RE = re.compile("[\u00ad\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]")
EN_FUNCTION_WORDS = frozenset(
    "the a an and or of to in on at for with from by is are was were be been this that these those "
    "your you it its not could cannot can will would should please there here than then into".split()
)


def placeholder_set(text: str) -> frozenset[str]:
    return frozenset(PLACEHOLDER_RE.findall(text or ""))


def letter_run(s: str) -> str:
    return re.sub(r"[^A-Za-z]", "", s or "")


def is_brand_or_tech_equal(en: str, vi: str) -> bool:
    a, b = letter_run(en).lower(), letter_run(vi).lower()
    if not a or a != b:
        return False
    return a in BRAND_TOKENS or len(a) <= 4


def parse_ts_messages(path: Path) -> list[tuple[str, str, str, str]]:
    """Return (context, source, translation, unfinished_flag) per message."""
    root = ET.parse(path).getroot()
    out: list[tuple[str, str, str, str]] = []
    for ctx in root.findall("context"):
        name_el = ctx.find("name")
        context = (name_el.text or "") if name_el is not None else ""
        for msg in ctx.findall("message"):
            src_el = msg.find("source")
            source = (src_el.text or "") if src_el is not None else ""
            tr_el = msg.find("translation")
            if tr_el is None:
                out.append((context, source, "", "missing"))
                continue
            unfinished = tr_el.attrib.get("type", "")
            text = tr_el.text or ""
            if unfinished == "vanished":
                text = ""
            out.append((context, source, text, unfinished))
    return out


def check_ts(path: Path, lang: str) -> int:
    errors: list[str] = []
    messages = parse_ts_messages(path)
    if not messages:
        errors.append(f"{path}: no messages found")
    for context, source, translation, unfinished in messages:
        loc = f"{path} [{context!r}] {source[:60]!r}"
        if unfinished in ("unfinished", "missing", "vanished") or not translation.strip():
            errors.append(f"{loc}: missing or unfinished translation")
            continue
        if CJK_RE.search(translation):
            errors.append(f"{loc}: CJK in translation")
        if placeholder_set(source) != placeholder_set(translation):
            errors.append(
                f"{loc}: placeholder/HTML mismatch "
                f"{sorted(placeholder_set(source))} vs {sorted(placeholder_set(translation))}"
            )
        if lang == "vi":
            # Invisible characters (zero-width, bidi, soft hyphen) can hide untranslated English.
            if INVISIBLE_RE.search(translation):
                errors.append(f"{loc}: contains invisible/zero-width characters")
                continue
            plain = re.sub(r"<[^>]+>", "", translation)
            english = [w for w in re.findall(r"[A-Za-z]+", plain) if w.lower() in EN_FUNCTION_WORDS]
            if len(english) >= 2:
                errors.append(f"{loc}: English words in Vietnamese text: {english[:5]}")
                continue
            letters = re.findall(r"[A-Za-z]{3,}", plain)
            if letters:
                with_diacritic = sum(1 for w in letters if VI_DIACRITIC_RE.search(w))
                if with_diacritic / len(letters) < 0.70:
                    errors.append(f"{loc}: fewer than 70% of letter words have Vietnamese diacritics")
            long_pairs = [
                (source, translation)
                for source, translation in [(source, translation)]
                if len(letter_run(translation)) >= 3
            ]
            if long_pairs:
                same_as_en = sum(
                    1
                    for s, t in long_pairs
                    if s.strip() == t.strip() or (letter_run(s).lower() == letter_run(t).lower() and not is_brand_or_tech_equal(s, t))
                )
                if same_as_en / len(long_pairs) > 0.05:
                    errors.append(f"{loc}: translation equals English source too often for vi")
    if errors:
        for line in errors:
            print(line, file=sys.stderr)
        print(f"{len(errors)} problem(s) in {path}", file=sys.stderr)
        return 1
    print(f"OK: {path} ({lang}, {len(messages)} messages)")
    return 0


def load_json_catalog_strings(path: Path) -> list[tuple[str, str]]:
    """Parse TS or TS-like JSON export; for .ts reuse parse_ts_messages."""
    if path.suffix.lower() == ".ts":
        return [(s, t) for _, s, t, _ in parse_ts_messages(path)]
    data = json.loads(path.read_text(encoding="utf-8"))
    pairs: list[tuple[str, str]] = []

    def walk(obj, prefix: str = "") -> None:
        if isinstance(obj, dict):
            for k, v in obj.items():
                walk(v, f"{prefix}.{k}" if prefix else k)
        elif isinstance(obj, list):
            for i, v in enumerate(obj):
                walk(v, f"{prefix}[{i}]")
        elif isinstance(obj, str):
            pairs.append((prefix, obj))

    walk(data)
    return pairs


def check_json_catalog(path: Path, lang: str, en_path: Path) -> int:
    # Frontend catalogues (frontend/src/i18n/*.ts) are TypeScript object literals, not Qt XML.
    if not en_path.read_text(encoding="utf-8").lstrip().startswith("<"):
        import importlib.util
        spec = importlib.util.spec_from_file_location("check_frontend_catalog", Path(__file__).with_name("check_frontend_catalog.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        result = mod.check_json_catalog(path, lang, en_path)
        if isinstance(result, int):
            return result
        for err in result:
            print(err)
        print(('FAIL' if result else 'OK') + f': {path} ({lang})')
        return 1 if result else 0
    if lang != "vi":
        print("json-catalog only supports --lang vi", file=sys.stderr)
        return 2
    en_map = {s: t for _, s, t, u in parse_ts_messages(en_path) if u not in ("unfinished", "missing", "vanished")}
    # For frontend JSON, keys are paths — match values to en catalog by value equality.
    en_by_value = {v: k for k, v in en_map.items()}
    errors: list[str] = []
    for key, value in load_json_catalog_strings(path):
        if not isinstance(value, str) or not value.strip():
            continue
        source = en_by_value.get(value, value)
        translation = value
        loc = f"{path} {key}"
        if CJK_RE.search(translation):
            errors.append(f"{loc}: CJK in catalogue value")
        if placeholder_set(source) != placeholder_set(translation):
            errors.append(f"{loc}: placeholder mismatch")
        letters = re.findall(r"[A-Za-z]{3,}", translation)
        if letters:
            with_diacritic = sum(1 for w in letters if VI_DIACRITIC_RE.search(w))
            if with_diacritic / len(letters) < 0.70:
                errors.append(f"{loc}: insufficient Vietnamese diacritics")
    if errors:
        for line in errors:
            print(line, file=sys.stderr)
        return 1
    print(f"OK: {path} (vi catalogue)")
    return 0


TEXT_SUFFIXES = {
    ".txt",
    ".md",
    ".json",
    ".ts",
    ".tsx",
    ".js",
    ".mjs",
    ".cjs",
    ".html",
    ".css",
    ".xml",
    ".svg",
    ".qm",
    ".ts",
    ".ini",
    ".py",
    ".sh",
    ".ps1",
    ".yml",
    ".yaml",
    ".toml",
    ".plist",
    ".rc",
    ".cmake",
    ".cmd",
    ".bat",
}


def is_probably_text(path: Path) -> bool:
    if path.suffix.lower() in TEXT_SUFFIXES or path.name in ("CMakeLists.txt", "Makefile"):
        return True
    return False


def scan_path(target: Path) -> int:
    hits: list[str] = []

    def check_name(p: Path) -> None:
        if CJK_RE.search(p.name):
            hits.append(f"CJK file name: {p}")

    def check_file(p: Path) -> None:
        check_name(p)
        if not is_probably_text(p):
            return
        try:
            text = p.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            return
        for i, line in enumerate(text.splitlines(), 1):
            if CJK_RE.search(line):
                hits.append(f"{p}:{i}: {line.strip()[:120]}")

    if target.is_file() and str(target).lower().endswith(".zip"):
        with zipfile.ZipFile(target) as zf:
            for info in zf.infolist():
                if info.is_dir():
                    continue
                name = info.filename
                if CJK_RE.search(Path(name).name):
                    hits.append(f"CJK zip entry: {name}")
                    continue
                if not is_probably_text(Path(name)):
                    continue
                try:
                    data = zf.read(info).decode("utf-8")
                except UnicodeDecodeError:
                    continue
                for i, line in enumerate(data.splitlines(), 1):
                    if CJK_RE.search(line):
                        hits.append(f"{name}:{i}: {line.strip()[:120]}")
    elif target.is_file():
        check_file(target)
    else:
        for p in sorted(target.rglob("*")):
            if p.is_dir():
                check_name(p)
                continue
            check_file(p)

    if hits:
        for h in hits:
            print(h, file=sys.stderr)
        print(f"{len(hits)} CJK hit(s) under {target}", file=sys.stderr)
        return 1
    print(f"OK: no CJK under {target}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="EN/VI translation and CJK checks")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_ts = sub.add_parser("ts", help="Validate Qt .ts catalogue")
    p_ts.add_argument("file", type=Path)
    p_ts.add_argument("--lang", choices=("en", "vi"), required=True)

    p_json = sub.add_parser("json-catalog", help="Validate frontend catalogue")
    p_json.add_argument("file", type=Path)
    p_json.add_argument("--lang", choices=("vi",), required=True)
    p_json.add_argument("--en", type=Path, required=True, dest="en_catalog")

    p_scan = sub.add_parser("scan", help="Scan tree or zip for CJK")
    p_scan.add_argument("path", type=Path)

    args = parser.parse_args()
    if args.cmd == "ts":
        return check_ts(args.file, args.lang)
    if args.cmd == "json-catalog":
        return check_json_catalog(args.file, args.lang, args.en_catalog)
    return scan_path(args.path)


if __name__ == "__main__":
    sys.exit(main())