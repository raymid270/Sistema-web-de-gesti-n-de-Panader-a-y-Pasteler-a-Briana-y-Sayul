#!/usr/bin/env sh
set -eu
API_URL="${API_URL:-http://localhost:3000/api/v1/health}"
WEB_URL="${WEB_URL:-http://localhost:5173}"
curl --fail --silent --show-error "$API_URL"
curl --fail --silent --show-error "$WEB_URL" >/dev/null
printf '\nPanGest services respond successfully.\n'
