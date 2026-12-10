#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# Scan for high-confidence credential material, not variable names or documentation.
if grep -RInE --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.expo --exclude=package-lock.json \
  'sk_live_[0-9A-Za-z]{16,}|rk_live_[0-9A-Za-z]{16,}|xox[baprs]-[0-9A-Za-z-]{10,}|eyJ[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----' .; then
  echo 'Potential credential found. Remove it or rotate the credential before release.' >&2
  exit 1
fi

echo 'No high-confidence credentials found in source tree.'
