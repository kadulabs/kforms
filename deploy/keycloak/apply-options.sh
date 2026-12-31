#!/bin/bash
# The realm is imported only once. This writes again in it what comes from the options of the installation, and leaves the
# administration of Keycloak in the same language as the rest. The name of the university is its argument, because it is the
# only one that changes without starting again.
set -euo pipefail

# Only what is in the JSON changes.
update() {
  printf '%s' "$2" | /opt/keycloak/bin/kcadm.sh update "$1" --file - --target-realm kaduforms --no-config \
    --server http://localhost:8080/auth --realm master \
    --client "$KC_BOOTSTRAP_ADMIN_CLIENT_ID" --secret "$KC_BOOTSTRAP_ADMIN_CLIENT_SECRET"
}

# Text for a JSON file.
quoted() {
  local value=${1//\\/\\\\}
  printf '"%s"' "${value//\"/\\\"}"
}

# Without a server of email, nobody could receive the link to change the password.
email='"resetPasswordAllowed": false, "smtpServer": {}'
if [ -n "${EMAIL_SERVER:-}" ]; then
  port=${EMAIL_SERVER##*:}
  has_user=$([ -n "${EMAIL_USER:-}" ] && echo true || echo false)
  # As Kadu Forms does it. Keycloak sends nothing if it asks the server to encrypt and it cannot.
  case $port in
    465) ssl=true starttls=false ;;
    587) ssl=false starttls=true ;;
    *) ssl=false starttls=$has_user ;;
  esac
  email="\"resetPasswordAllowed\": true, \"smtpServer\": {
    \"host\": $(quoted "${EMAIL_SERVER%:*}"), \"port\": \"$port\", \"ssl\": \"$ssl\", \"starttls\": \"$starttls\",
    \"from\": $(quoted "$EMAIL_FROM"), \"fromDisplayName\": $(quoted "$1"),
    \"auth\": \"$has_user\", \"user\": $(quoted "${EMAIL_USER:-}"), \"password\": $(quoted "${EMAIL_PASSWORD:-}") }"
fi
update realms/kaduforms "{ \"displayName\": $(quoted "$1"), $email }"
update clients/00000000-0000-4000-8000-000000000000 "{ \"baseUrl\": \"$PUBLIC_URL/manage\",
  \"redirectUris\": [\"$PUBLIC_URL/api/sign-in/callback\"], \"webOrigins\": [],
  \"attributes\": { \"post.logout.redirect.uris\": \"$PUBLIC_URL/*\" } }"
update realms/master '{ "internationalizationEnabled": true, "supportedLocales": ["es", "en"], "defaultLocale": "es" }'
