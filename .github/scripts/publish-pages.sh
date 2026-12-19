#!/usr/bin/env bash
# Commits a change to the gh-pages branch that GitHub Pages serves, and pushes it (decision 17).
#
#   publish-pages.sh site    <dist>
#   publish-pages.sh preview <dist> <pr>
#   publish-pages.sh remove  <pr>
#
# Needs GH_TOKEN (contents: write) and GITHUB_REPOSITORY. Several workflows write to the branch, so a
# rejected push starts again from the newest branch tip. The repository uses SHA-256 object IDs, so
# this uses plain git rather than an action (see ci.yml).
set -euo pipefail

mode="$1"; shift
here="$(cd "$(dirname "$0")/../.." && pwd)"
tool="$here/scripts/pages-branch.mjs"
case "$mode" in
  site) args=("$(realpath "$1")"); message="deploy: site from ${GITHUB_SHA:-main}" ;;
  preview) args=("$(realpath "$1")" "$2"); message="preview: PR #$2 at ${PREVIEW_SHA:-${GITHUB_SHA:-?}}" ;;
  remove) args=("$1"); message="preview: remove PR #$1" ;;
  *) echo "unknown mode: $mode" >&2; exit 2 ;;
esac

work="$(mktemp -d)"
cd "$work"
git init --object-format=sha256 -q .
git remote add origin "${PAGES_REMOTE:-https://github.com/$GITHUB_REPOSITORY}"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
auth="AUTHORIZATION: basic $(printf 'x-access-token:%s' "$GH_TOKEN" | base64 -w0)"

for attempt in 1 2 3 4 5; do
  if git -c http.extraheader="$auth" fetch -q --depth=1 --no-tags origin "+refs/heads/gh-pages:refs/remotes/origin/gh-pages" 2>/dev/null; then
    git checkout -q -B gh-pages refs/remotes/origin/gh-pages
    git clean -qfdx
  else
    echo "gh-pages does not exist yet; starting it"
    git checkout -q --orphan gh-pages
    git rm -rfq --ignore-unmatch . >/dev/null
  fi

  node "$tool" "$mode" "$work" "${args[@]}"
  git add -A
  if git diff --cached --quiet; then
    echo "Nothing to change on gh-pages"
    exit 0
  fi
  git commit -q -m "$message"
  if git -c http.extraheader="$auth" push -q origin gh-pages; then
    echo "Pushed to gh-pages: $message"
    exit 0
  fi
  echo "Push rejected (attempt $attempt); retrying from the newest gh-pages"
  sleep $((attempt * 5))
done
echo "Could not push to gh-pages" >&2
exit 1
