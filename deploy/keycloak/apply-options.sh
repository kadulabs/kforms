#!/bin/bash
# The realm is imported only once. This writes again in it what comes from the options of the installation, and leaves the
# administration of Keycloak in the same language as the rest. The name of the university is its argument, because it is the
# only one that changes without starting again.
set -euo pipefail

update() {
  /opt/keycloak/bin/kcadm.sh update "$@" --no-config --server http://localhost:8080/auth --realm master \
    --client "$KC_BOOTSTRAP_ADMIN_CLIENT_ID" --secret "$KC_BOOTSTRAP_ADMIN_CLIENT_SECRET"
}

# Text for a JSON file.
quoted() {
  local value=${1//\\/\\\\}
  printf '"%s"' "${value//\"/\\\"}"
}

# Without a server of email, nobody could receive the link to change the password.
if [ -n "${EMAIL_SERVER:-}" ]; then
  port=${EMAIL_SERVER##*:}
  is_tls=$([ "$port" = 465 ] && echo true || echo false)
  has_user=$([ -n "${EMAIL_USER:-}" ] && echo true || echo false)
  email="\"resetPasswordAllowed\": true, \"smtpServer\": {
    \"host\": $(quoted "${EMAIL_SERVER%:*}"), \"port\": \"$port\",
    \"from\": $(quoted "$EMAIL_FROM"), \"fromDisplayName\": $(quoted "$1"),
    \"ssl\": \"$is_tls\", \"starttls\": \"true\", \"auth\": \"$has_user\",
    \"user\": $(quoted "${EMAIL_USER:-}"), \"password\": $(quoted "${EMAIL_PASSWORD:-}") }"
else
  email='"resetPasswordAllowed": false, "smtpServer": {}'
fi
printf '{ "displayName": %s, %s }' "$(quoted "$1")" "$email" | update realms/kforms --merge --file -
update clients/00000000-0000-4000-8000-000000000000 --target-realm kforms --set "baseUrl=$PUBLIC_URL/manage" \
  --set "redirectUris=[\"$PUBLIC_URL/api/sign-in/callback\"]" \
  --set "attributes.\"post.logout.redirect.uris\"=$PUBLIC_URL/"
update realms/master --set internationalizationEnabled=true --set 'supportedLocales=["es","en"]' --set defaultLocale=es
