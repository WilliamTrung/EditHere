# EditHere Contributor License Agreement (CLA)

English translation of the upstream document. The upstream original (https://github.com/Inginnng/EditHere) is the authoritative version.

Current agreement: **v2**. Full terms: **[cla/v2.md](cla/v2.md)**. Consent records tie to that file’s version and SHA-256; terms do not change in place after publication—new versions need new acceptance.

You keep copyright and grant the project author rights to distribute the contribution, offer commercial licenses, and release under other licenses. End-user rights follow whatever license the author actually grants; the CLA does not automatically grant commercial rights to everyone.

## How to accept

1. On your first PR, read the full agreement and **check the box yourself** in the PR template (or edit the PR description after opening).
2. Automation verifies the GitHub account matches the PR author and records version, file digest, account ID, PR, time, and source.
3. **One acceptance per account per version**; later PRs reuse the record.

Other authors on a PR must comment with the checkbox text using their own GitHub accounts. Submitters cannot accept for others; corporate authorization follows the entity process below.

```markdown
- [x] I have read and agree to the [EditHere Contributor License Agreement v2](https://github.com/Inginnng/EditHere/blob/codex/native/cla/v2.md), confirm I have the right to submit these contributions, and authorize the project author to offer commercial and other licenses as described in the agreement.
```

Records are stored on branch `cla-signatures` at `signatures/v2/<GitHub numeric ID>.json`. That branch is for archival consent; it must allow workflow writes. Public records omit email, ID documents, and addresses. Do not edit records instead of contributor acceptance.

PRs with unconfirmed authors, unidentifiable commit authors, or incomplete verification keep the `CLA` check failing. PRs with `Co-authored-by` or more authors than the API lists need maintainer review; bots do not guess accounts from email. Each contributor should confirm; maintainers still verify third-party content and rights. Account renames do not require re-acceptance (numeric ID is stored). v1 records are not treated as v2; v1 grants are not automatically revoked.

## Corporate contributions

If an employer or organization owns the rights, a personal checkbox does not replace organizational authorization. An authorized representative must provide the organizational declaration required in [v2](cla/v2.md) covering contributor accounts; maintainers verify before merge. A representative’s checkbox does not extend to all employees automatically.

## Maintainer configuration

Implementation: [CLA workflow](.github/workflows/cla.yml) and [config](.github/cla/config.json). The workflow runs trusted default-branch code only—it does not check out or run PR code and does not lock merged threads.

After enablement, require check **`CLA`** for merge. The workflow file must exist on the GitHub default branch for comment events. Branch protection and Actions permissions must be set in GitHub settings; local files alone do not enable remote rules.

API or status-write failures fail the workflow; if comment events cannot read the PR head or GitHub rejects status writes, prior green on that head is not proof of current verification—re-run after fixing.

Local check: `node --test tests/cla_check_test.cjs`. Read-only [test workflow](.github/workflows/cla-tests.yml) exercises authorization boundaries; it may test PR code but does not get signature write access.