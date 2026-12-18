# Contributing to EditHere

Issues, suggestions, and patches are welcome. The project uses C++20 and Qt 6 Widgets; see [Development](docs/DEVELOPMENT.md) for build and test steps.

## Reporting issues

Include OS version, app version, reproduction steps, and screenshots or sample projects you can share. For install or update problems, attach installer output or logs when possible.

## Submitting patches

1. Small changes can go straight to a PR; for larger work, open an issue first to align on the approach.
2. Explain motivation, scope, and how you verified the change (which tests, which platforms).
3. Match existing code style; avoid unrelated formatting or drive-by refactors.
4. If you change feedback JSON or project file formats, update the matching files under `schema/` and the docs.
   - Favorites are stored with `.edithere` projects. Single-page feedback uses `favorite: true`; desktop image sets use per-page `document.favorite`. External path lists may use page-level `favorite`; page-level wins on load.
   - Omit the field when a page is not favorited; older readers still work. Single-page or desktop image sets that include favorites need a newer reader; strict 3.0.0 project validation rejects unknown fields.
   - After Exploded View moves, source holes are mosaicked; the canvas and direct PNG export show this. Reopening a project redraws hole checkers in the layout.
5. Save Windows PowerShell scripts as **UTF-8 with BOM**. PowerShell 5.1 decodes BOM-less UTF-8 as the system ANSI code page, which breaks Chinese string literals and can break script parsing.

## Releases

Official releases must pass public release acceptance on GitHub, AtomGit, and Gitee. See [Releasing](docs/RELEASING.md) for the workflow and recovery steps.

## License for contributions

External contributions must accept the [Contributor License Agreement v2](cla/v2.md) before merge. You keep copyright and grant the project author permission to distribute the contribution with the project, offer commercial licenses, and release under other licenses. Public releases stay under [PolyForm Noncommercial License 1.0.0](LICENSE); the CLA does not grant commercial rights to end users.

**First-time contributors check the box in the PR template themselves**; you can also edit the PR description after opening. One confirmation per GitHub account per CLA version is enough for later PRs. Maintainers must not check on your behalf.

The [workflow](.github/workflows/cla.yml) records account, CLA version, file hash, PR, and time, and checks other authors on the PR. Co-authors comment with the checkbox text from [CLA.md](CLA.md). Unidentified authors are not auto-exempt; corporate rights need valid corporate authorization, not a personal checkbox.

Bug reports, questions, and feature ideas do not require the CLA; code or assets you want merged follow the contribution process. Third-party code, assets, and dependencies need clear provenance and licenses; the CLA does not replace them.

## Name and brand

EditHere name and marks are not licensed here. Forks and redistributions should use your own product name and state that yours is derived; see [Trademark policy](TRADEMARK-POLICY.md).