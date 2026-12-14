#!/usr/bin/env bash
#
# Opens an issue when "Tested up to" in README.txt is behind the latest
# WordPress, and closes it when the plugin is tested with that version.
#
# Needs GH_TOKEN and GH_REPO for the GitHub CLI.

set -euo pipefail

TITLE='The plugin is not tested with the latest WordPress'

tested=$(sed -nE 's/^Tested up to:[[:space:]]*([0-9]+(\.[0-9]+)*).*/\1/p' README.txt | head -n1)
latest=$(curl -fsS --retry 3 'https://api.wordpress.org/core/version-check/1.7/' | jq -r '.offers[0].version')

if ! [[ "$tested" =~ ^[0-9]+\.[0-9]+ && "$latest" =~ ^[0-9]+\.[0-9]+ ]]; then
  echo "::error::Could not read the versions: tested up to \"${tested}\", latest WordPress \"${latest}\"."
  exit 1
fi

# WordPress.org compares the major versions: "7.2" covers 7.2.1.
tested=$(cut -d. -f1,2 <<< "$tested")
latest=$(cut -d. -f1,2 <<< "$latest")
newest=$(printf '%s\n%s\n' "$tested" "$latest" | sort -V | tail -n1)
issue=$(gh issue list --state open --search "\"${TITLE}\" in:title" --json number,title \
  --jq "map(select(.title == \"${TITLE}\")) | .[0].number // empty")

echo "Tested up to ${tested}, the latest WordPress is ${latest}."

if [ "$newest" = "$tested" ]; then
  if [ -n "$issue" ]; then
    gh issue close "$issue" --comment "\"Tested up to\" is ${tested} now, the latest WordPress is ${latest}."
  fi

  exit 0
fi

if [ -n "$issue" ]; then
  echo "Issue #${issue} is already open."
  exit 0
fi

gh issue create --title "$TITLE" --body "\"Tested up to\" in \`README.txt\` is **${tested}**, the latest WordPress is **${latest}**.

Run the tests with WordPress ${latest} (CI does it with the latest version on every pull request), then set \`Tested up to: ${latest}\` in \`README.txt\`. WordPress.org shows a warning on the page of a plugin that is not tested with the last releases."
