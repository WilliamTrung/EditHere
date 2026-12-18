#!/usr/bin/env python3
"""Minimal EN/VI checker for P-006 (json-catalog + scan)."""
from __future__ import annotations

import argparse
import json
import re
import sys
import zipfile
from pathlib import Path

CJK_RE = re.compile(r"[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]")
PLACEHOLDER_RE = re.compile(r"%[1-9LnL]?\d?|%\{[^}]+\}|\{[a-zA-Z0-9_]+\}")
HTML_TAG_RE = re.compile(r"<[^>]+>")

TEXT_EXTENSIONS = {
    ".txt", ".md", ".json", ".xml", ".html", ".htm", ".css", ".js", ".mjs", ".cjs",
    ".ts", ".tsx", ".svg", ".vue", ".yml", ".yaml", ".ini", ".ps1", ".bat", ".cmd",
    ".qm", ".ts", ".csv", ".plist",
}

VI_DIACRITIC = re.compile(
    r"[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ"
    r"ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]"
)

BRAND_TOKENS = frozenset(
    {
        "edithere", "edit here", "json", "mcp", "ocr", "url", "png", "svg", "api",
        "http", "https", "github", "markdown", "ctrl", "hdr", "dwm", "uia", "qt6",
        "c++", "openai", "anthropic", "deepseek", "glm", "kimi", "z.ai", "zhipu",
        "mcp", "cli", "hud", "inventory", "esc", "codex", "cursor", "windsurf",
        "gitee", "atomgit", "miib", "utf-16", "mb", "mib", "dpi", "windows",
    }
)


def placeholders(text: str) -> frozenset[str]:
    return frozenset(PLACEHOLDER_RE.findall(text)) | frozenset(HTML_TAG_RE.findall(text))


def parse_ts_catalog(path: Path) -> dict[str, str]:
    text = path.read_text(encoding="utf-8")
    pairs = re.findall(r'"([^"]+)":\s*"((?:[^"\\]|\\.)*)"', text)
    return {k: bytes(v, "utf-8").decode("unicode_escape") if "\\" in v else v for k, v in pairs}


def is_brand_only(s: str) -> bool:
    letters = re.sub(r"[^a-zA-Z0-9]+", " ", s).strip().lower()
    if not letters:
        return True
    tokens = letters.split()
    return all(t in BRAND_TOKENS or t.isdigit() for t in tokens)


def check_json_catalog(
    catalog_path: Path, lang: str, en_path: Path | None
) -> list[str]:
    errors: list[str] = []
    catalog = parse_ts_catalog(catalog_path)
    en_catalog: dict[str, str] = {}
    if en_path:
        en_catalog = parse_ts_catalog(en_path)

    if lang == "vi":
        vi_with_diacritic = 0
        vi_long = 0
        vi_same_as_en = 0
        vi_total = 0

    for key, value in catalog.items():
        if not value or value.strip() == "":
            errors.append(f"{key}: empty translation")
            continue
        if CJK_RE.search(value):
            errors.append(f"{key}: CJK in translation: {value!r}")
        source = en_catalog.get(key, value)
        if placeholders(value) != placeholders(source):
            errors.append(
                f"{key}: placeholder mismatch source={placeholders(source)!r} trans={placeholders(value)!r}"
            )

        if lang == "vi":
            vi_total += 1
            letter_count = len(re.sub(r"[^a-zA-ZàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]", "", value))
            if letter_count >= 3:
                vi_long += 1
                if VI_DIACRITIC.search(value):
                    vi_with_diacritic += 1
            en_val = en_catalog.get(key, "")
            if en_val and value.strip() == en_val.strip() and not is_brand_only(value):
                vi_same_as_en += 1

    if lang == "vi" and vi_total:
        if vi_long and vi_with_diacritic / vi_long < 0.70:
            errors.append(
                f"vi: only {vi_with_diacritic}/{vi_long} long strings have Vietnamese diacritics (need >= 70%)"
            )
        if vi_total and vi_same_as_en / vi_total > 0.05:
            errors.append(
                f"vi: {vi_same_as_en}/{vi_total} translations equal English (max 5%)"
            )

    return errors


def scan_path(target: Path) -> list[str]:
    findings: list[str] = []
    if target.suffix.lower() == ".zip" and target.is_file():
        with zipfile.ZipFile(target) as zf:
            for name in zf.namelist():
                if CJK_RE.search(name):
                    findings.append(f"zip name: {name}")
                if Path(name).suffix.lower() in TEXT_EXTENSIONS:
                    try:
                        data = zf.read(name)
                    except KeyError:
                        continue
                    try:
                        text = data.decode("utf-8")
                    except UnicodeDecodeError:
                        continue
                    for i, line in enumerate(text.splitlines(), 1):
                        if CJK_RE.search(line):
                            findings.append(f"{name}:{i}: {line.strip()[:120]}")
        return findings

    if target.is_file():
        if CJK_RE.search(target.name):
            findings.append(f"file name: {target}")
        if target.suffix.lower() in TEXT_EXTENSIONS:
            try:
                text = target.read_text(encoding="utf-8")
            except (UnicodeDecodeError, OSError):
                return findings
            for i, line in enumerate(text.splitlines(), 1):
                if CJK_RE.search(line):
                    findings.append(f"{target}:{i}: {line.strip()[:120]}")
        return findings

    for path in sorted(target.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(target)
        if CJK_RE.search(path.name):
            findings.append(f"file name: {rel}")
        if path.suffix.lower() not in TEXT_EXTENSIONS:
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        for i, line in enumerate(text.splitlines(), 1):
            if CJK_RE.search(line):
                findings.append(f"{rel}:{i}: {line.strip()[:120]}")
    return findings


def main() -> int:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="cmd", required=True)

    jc = sub.add_parser("json-catalog")
    jc.add_argument("file")
    jc.add_argument("--lang", required=True, choices=("vi", "en"))
    jc.add_argument("--en", dest="en_file")

    sc = sub.add_parser("scan")
    sc.add_argument("path")

    args = parser.parse_args()
    if args.cmd == "json-catalog":
        path = Path(args.file)
        en_path = Path(args.en_file) if args.en_file else None
        errors = check_json_catalog(path, args.lang, en_path)
        for e in errors:
            print(e, file=sys.stderr)
        return 1 if errors else 0

    if args.cmd == "scan":
        findings = scan_path(Path(args.path))
        for f in findings:
            print(f)
        return 1 if findings else 0

    return 2


if __name__ == "__main__":
    sys.exit(main())