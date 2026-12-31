#!/usr/bin/env bash
# Builds the two images of an installation in this machine: scripts/images.sh [version]
# Without a version, with the one that the script kaduforms installs. With `--push` after it, they are published, for every
# processor and without staying here.
set -euo pipefail
cd "$(dirname "$0")/.."

version=${1:-$(sed -n 's/^version=.*:-\([^}]*\)}.*/\1/p' kaduforms)}
revision=$(git rev-parse HEAD 2> /dev/null || true)
where=(--load)
[ "${2:-}" != --push ] || where=(--push --platform "linux/amd64,linux/arm64")
for image in "kaduforms Dockerfile" "kaduforms-keycloak deploy/keycloak/Dockerfile"; do
  read -r name file <<<"$image"
  docker buildx build --quiet "${where[@]}" --build-arg "RELEASE=$version" --file "$file" \
    --label "org.opencontainers.image.source=https://github.com/${GITHUB_REPOSITORY:-kadulabs/kforms}" \
    --label "org.opencontainers.image.revision=$revision" --label "org.opencontainers.image.version=$version" \
    --label "org.opencontainers.image.licenses=Apache-2.0" \
    --tag "ghcr.io/kadulabs/$name:$version" . > /dev/null
  echo "ghcr.io/kadulabs/$name:$version"
done
