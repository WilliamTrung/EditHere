# Local communication and update verification

## Local communication

Desktop forwarding and agent IPC validate a 256-bit random credential generated for the current GUI session before running commands. The credential lives in a private per-user directory and rotates on each GUI start; the CLI and a second GUI read it automatically—do not put tokens in MCP config, command lines, or logs.

Both ends validate OS identity: UID on Unix, SID and integrity level on Windows. A Windows GUI running elevated disables IPC but remains usable manually. After upgrades, save work, restart the GUI, and use the matching CLI; old unauthenticated commands are not executed in a degraded mode.

The trust boundary is the current OS account and its integrity level. Malware that can read that account’s credentials, invoke the CLI, or inject into that account’s processes is still inside the boundary; tokens do not isolate arbitrary same-account malware. Do not share the credential directory with other accounts or untrusted environments.

## Windows updates

In-app install checks the file’s SHA-256 name first, then verifies the package using the trust mode selected at build time. Download servers, release metadata, runtime, and settings cannot supply or replace the trust root. Verification holds handles that block write/replace until launch; on identity failure, no install confirmation is shown and the installer is not started.

- **Certificate mode**: When build flag `EDITHERE_UPDATE_PUBLISHER_CERT_SHA256` is set, Windows Authenticode must pass, including the publisher certificate DER SHA-256 fingerprint baked in. Invalid config fails at build time; signing failure never falls back to project signing.
- **Project signing mode**: Without a certificate fingerprint, verification uses the P-256 public key compiled in `app/updatekey.h`. Native Windows CNG (bcrypt) verifies ECDSA P-256/SHA-256 without new crypto runtime dependencies. An empty public key disables in-app install and offers the release page only.
- **First migration**: 0.12.7 and earlier need one manual install of a build with the production public key; later signed updates can be verified. Project signing is not a publicly trusted Windows code-signing certificate; “Unknown publisher” and SmartScreen may still appear. The app does not modify the system trust store or disable security checks.

Signature files use the exact installer name plus `.sig`, max 1024 bytes; checksum files max 4096 bytes. Payload is strict ASCII/LF (including LF on the last line):

```text
EditHere Windows Update Signature v1
<X.Y.Z without v prefix>
<exact installer file name>
<64 lowercase hex SHA-256>
```

Then one line of canonical Base64 (88 characters) for 64-byte IEEE P1363 `r||s`, plus LF. CNG verifies SHA-256 over that payload. Version components are non-negative 32-bit integers without leading zeros; signed installers accept only stable name `EditHere-win-x64-setup.exe` or the exact historical name for that version. New releases sign only the final stable name. Version must exceed the running client to block replaying old signatures as new; cross-version, cross-filename, hash mismatch, tampering, missing, oversize, or malformed signatures are rejected.

Update sources include GitHub, Gitee, and AtomGit; AtomGit downloads only through fixed project/tag/attachment public APIs, not arbitrary storage URLs from release metadata. Package, checksum, and signature must come from the same repo, source, and version tag; prefer a complete signed set for a version—do not stitch mirrors. Missing signatures on a newer release still show the new version and manual download, not an older signed package posing as new. Cancel, failure, retry, and object teardown abort and release metadata requests.

The signing private key is used only for tag releases; env/repo secret `EDITHERE_UPDATE_SIGNING_KEY` holds unencrypted P-256 PKCS#8 PEM (LF)—never command lines, source, artifacts, or logs. PR and platform builds do not receive the key. Signing runs after all byte changes, stable naming, and SHA-256 generation; verify tag/source version and key pair match, then re-verify in a public-key-only step; mismatch aborts release. Key/certificate rotation must go through existing trust or an explicit manual upgrade—never accept dynamic rotation from the same release. Private key custody and backup need separate authorization; test keys must not be production trust roots.

GitHub releases stay draft until uploads finish; the GitHub API checks each asset’s state, size, and SHA-256 before publish. Re-runs can add missing draft assets but do not overwrite published same-tag releases. That check covers the release pipeline; clients still verify downloaded installers with the built-in public key or certificate.

## Feedback file publication

Feedback is written to a temporary file, then published atomically without replace: `link()` on Unix, `MoveFileExW()` without replace on Windows. If another process owns the target path, publication fails and keeps the existing target—no following symlinks, no overwrite. Path pre-checks only produce friendly errors; the final publish operation enforces no overwrite. `linkat(..., AT_SYMLINK_FOLLOW)` applies to the source path and does not fix a race on the target.