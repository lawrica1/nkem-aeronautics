#!/usr/bin/env bash
set -Eeuo pipefail

if [[ "${SSH_ORIGINAL_COMMAND:-}" =~ ^deploy[[:space:]]([0-9a-f]{40})$ ]]; then
  commit="${BASH_REMATCH[1]}"
else
  echo "Only 'deploy <40-character-git-commit>' is permitted." >&2
  exit 2
fi

cd /var/www/nkem-aeronautics
git fetch origin main

# The repository checkout intentionally stays on the previously deployed commit.
# Run the deployment logic from the exact commit requested by GitHub Actions so
# changes to the deployment script can bootstrap themselves safely.
deploy_script="$(mktemp /tmp/nkem-deploy.XXXXXX)"
trap 'rm -f -- "$deploy_script"' EXIT
git show "${commit}:deploy/scripts/deploy-production.sh" >"$deploy_script"
chmod 700 "$deploy_script"
bash "$deploy_script" "$commit"
