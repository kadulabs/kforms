#!/usr/bin/env bash
# Builds in this machine the two images of an installation, as a release would publish them.
# Without a version, with the one that the script kforms installs.
set -euo pipefail
cd "$(dirname "$0")/.."

version=${1:-$(sed -n 's/^version=.*:-\(.*\)}.*/\1/p' kforms)}
for image in "kforms Dockerfile" "kforms-keycloak deploy/keycloak/Dockerfile"; do
  read -r name file <<<"$image"
  docker build --quiet --build-arg "RELEASE=$version" --file "$file" --tag "ghcr.io/kadulabs/$name:$version" . >/dev/null
  echo "ghcr.io/kadulabs/$name:$version"
done
