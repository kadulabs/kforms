#!/usr/bin/env bash
# The checks that need no code: scripts/check.sh [content|workflows|secrets|markdown|links|openspec|docs]
# Without a name, all of them. The CI runs these same ones, each one in its job.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

in_docker() {
  docker run --rm --volume "$PWD:/repo:ro" --workdir /repo "$@"
}

content() { python3 scripts/check_content.py ${REQUIRE:+--require}; }

workflows() {
  in_docker rhysd/actionlint:1.7.12@sha256:b1934ee5f1c509618f2508e6eb47ee0d3520686341fec936f3b79331f9315667
  in_docker koalaman/shellcheck:v0.11.0@sha256:61862eba1fcf09a484ebcc6feea46f1782532571a34ed51fedf90dd25f925a8d kaduforms scripts/*.sh
}

secrets() {
  local history output
  # In another working tree (`git worktree`), the history is out of this directory.
  history=$(git rev-parse --path-format=absolute --git-common-dir)
  output=$(docker run --rm --volume "$PWD:/repo:ro" --volume "$history:$history:ro" \
    ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f \
    git --redact --no-banner --no-color /repo 2>&1) || { echo "$output"; return 1; }
  echo "$output"
  # When it cannot read the history it says that there are no leaks.
  grep --quiet ' [1-9][0-9]* commits scanned' <<< "$output" || { echo "No commit has been scanned." >&2; return 1; }
}

markdown() { npx --yes markdownlint-cli2@0.25.0 "**/*.md"; }

links() {
  # Only the files of the repository: `node_modules` has thousands of links of other people.
  git ls-files -z --cached --others --exclude-standard '*.md' \
    | xargs -0 docker run --rm --volume "$PWD:/repo:ro" --workdir /repo \
      lycheeverse/lychee:0.24.2@sha256:e2d19e57cf6ab037026f20b8e449a1f30d9d7f81eef4194763aab2eab20bd28d --no-progress
}

openspec() {
  OPENSPEC_TELEMETRY=0 npx --yes @fission-ai/openspec@2.4.2 validate --all --strict --no-interactive
}

docs() { scripts/docs.sh build; }

all=(content workflows secrets markdown links openspec docs)
[ $# -gt 0 ] || set -- "${all[@]}"
for check in "$@"; do
  [[ " ${all[*]} " == *" $check "* ]] || { sed -n '2,3s/^# //p' "$0" >&2; exit 2; }
  echo "== $check"
  "$check"
done
