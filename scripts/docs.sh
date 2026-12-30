#!/usr/bin/env bash
# The site of the documentation: `scripts/docs.sh` to see it while it is written, only in this machine, and
# `scripts/docs.sh build` to leave it in site/, failing if something is wrong.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

zensical() {
  uv run --no-project --python 3.12 --with-requirements docs/requirements.txt zensical "$@"
}

case ${1:-serve} in
  serve) zensical serve --dev-addr 127.0.0.1:8000 ;;
  build) zensical build --strict ;;
  *) sed -n '2,3s/^# //p' "$0" >&2; exit 2 ;;
esac
