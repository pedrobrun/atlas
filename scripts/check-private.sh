#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

terms_file=.private-terms
if [ ! -s "$terms_file" ]; then
  echo "check-private: no $terms_file (one private term per line). Create it before committing." >&2
  exit 1
fi
if git ls-files --error-unmatch "$terms_file" >/dev/null 2>&1; then
  echo "check-private: $terms_file is tracked by git. Remove it from the index: git rm --cached $terms_file" >&2
  exit 1
fi

pattern=$(grep -vE '^\s*(#|$)' "$terms_file" | sed 's/[][\.*^$/]/\\&/g' | paste -sd'|' -)
range=${1:---all}
found=0

# A link stores its target as a blob. Searching the linked file misses that
# text and can read outside the checkout. Inspect staged and past targets,
# including links that were later removed or introduced in a merge.
links=$(
  {
    git ls-files --stage | awk '$1 == "120000" {print $2}'
    git log "$range" -m --format= --raw --no-renames --no-abbrev | awk '$2 == "120000" {print $4}'
  } | sort -u
)
check_link() {
  case "$1" in
    /* | [a-zA-Z]:[/\\]* | \\\\*)
      echo "check-private: absolute symlink target found. Use a relative link or ignore it." >&2
      exit 1
      ;;
  esac
}

for blob in $links; do
  target=$(git cat-file blob "$blob")
  check_link "$target"
done

# Check unstaged links as well. git grep skips links instead of following them.
git ls-files -co --exclude-standard -z -- . ':!vendor' |
  while IFS= read -r -d '' file; do
    if [ -L "$file" ]; then
      target=$(readlink "$file")
      check_link "$target"
    fi
  done
if git grep --untracked --exclude-standard -nIiE -e "$pattern" -- . ':!vendor'; then
  found=1
else
  status=$?
  if [ "$status" -ne 1 ]; then exit "$status"; fi
fi
if git log "$range" -p --format='commit %H%n%an <%ae>%n%B' -- . ':!vendor' | grep -nIiE "$pattern"; then found=1; fi
if git for-each-ref --format='%(refname:short)' refs/heads | grep -iE "$pattern"; then found=1; fi

if [ "$found" = 1 ]; then
  echo "check-private: private terms found (above). Nothing may be pushed until they are gone from files AND history." >&2
  exit 1
fi
echo "check-private: clean"
