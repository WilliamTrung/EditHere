# EditHere release process

A formal release is complete only when **GitHub, AtomGit, and Gitee** each have a public release. GitHub is the sole source for release notes, signatures, checksums, and installers. The same tag name on all three sites must point at the same commit.

## Normal release

1. Build and publish through the GitHub Actions **Release** workflow. Pushing tag `vX.Y.Z` triggers it. The workflow builds and verifies assets, then publishes the GitHub release.
2. `mirror-release` downloads every asset from the published GitHub release and checks file names, sizes, and SHA-256. Gitee and AtomGit pull branches and tags from GitHub only. The workflow waits up to about five minutes per mirror for the tag, confirms the commit, then publishes each site’s release.
3. Only after `mirror-release` succeeds should you notify users, update download links, or mark tasks done. The job re-checks both mirrors via public APIs. AtomGit must have every asset; Gitee assets must be uploaded natively or meet the quota fallback below.

## Recovery after failure

- **Missing or mismatched tags**: After a timeout, run **Update** under Gitee “repository mirror management”, or **Sync now** under AtomGit “repository mirror”. If mirroring is manual, refresh mirrors before each release. Once tags are visible, run `mirror_only`. If the same tag points at different commits, investigate before continuing.
- **AtomGit API rejects writes to the mirror repo**: On AtomGit, create a release for the synced tag, paste GitHub release notes, and upload every asset downloaded and verified from GitHub. If GitHub marks the release as latest, set latest on AtomGit too.
- **Gitee attachment quota**: Upload what fits. For quota-blocked files only, add direct AtomGit links for the same version (after AtomGit acceptance) in the Gitee release notes. The workflow records native vs link counts. Fix other upload errors and retry.
- **Re-mirror or re-verify only**: In GitHub Actions **Release → Run workflow** on the default branch, enter the published GitHub tag, enable `mirror_only`, disable `validate_only`. This reuses original packages, fills gaps, and re-checks both sites. The workflow needs `GITEE_TOKEN` and `ATOMGIT_TOKEN` for API writes; already-complete public releases can be verified only.

## Mirror configuration

Gitee and AtomGit both use GitHub → domestic **pull** mirroring for branches, tags, and commits. `mirror-release` owns release notes, attachments, and public acceptance on both sites.