#!/usr/bin/env bash
# Publish desktop builds to the team hub's /download page.
# Files go into the running container's data volume (/data/releases), never into git.
#
#   team/publish-release.sh <version> <file>...      e.g. team/publish-release.sh 0.14.23-team.1 dist/*.exe dist/*.zip
#
# Env: SSH_TARGET (default msi), SSH_OPTS (e.g. "-o HostName=100.79.204.29"), CONTAINER (default edithere-team).
set -euo pipefail
version="${1:?version required}"; shift
[ "$#" -gt 0 ] || { echo "no files given" >&2; exit 1; }
target="${SSH_TARGET:-msi}"; container="${CONTAINER:-edithere-team}"
# shellcheck disable=SC2086
ssh_cmd() { ssh -o BatchMode=yes ${SSH_OPTS:-} "$target" "$@"; }
stage=$(mktemp -d); trap 'rm -rf "$stage"' EXIT
for f in "$@"; do
  name=$(basename "$f")
  [[ "$name" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*\.(exe|zip)$ ]] || { echo "bad file name: $name" >&2; exit 1; }
  cp "$f" "$stage/$name"
done
(cd "$stage" && sha256sum -- *.exe *.zip 2>/dev/null > SHA256SUMS.txt; printf '%s\n' "$version" > version.txt)
remote=/tmp/edithere-release-$$
ssh_cmd "mkdir -p $remote"
# shellcheck disable=SC2086
scp -o BatchMode=yes ${SSH_OPTS:-} "$stage"/* "$target:$remote/"
ssh_cmd "set -e
  docker exec -u 0 $container sh -c 'mkdir -p /data/releases && rm -f /data/releases/*.exe /data/releases/*.zip /data/releases/*.txt'
  for f in $remote/*; do docker cp \"\$f\" $container:/data/releases/; done
  docker exec -u 0 $container sh -c 'chown -R node:node /data/releases && chmod 644 /data/releases/*'
  rm -rf $remote
  docker exec $container ls -la /data/releases"
echo "Published $version: https://edithere.williamthanhtrung.id.vn/download"
