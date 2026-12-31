#!/bin/bash
# The realm is imported only once. This writes again in it what comes from the options of the installation, and leaves the
# administration of Keycloak in the same language as the rest. The name of the university is its argument, because it is the
# only one that changes without starting again.
set -euo pipefail

update() {
  /opt/keycloak/bin/kcadm.sh update "$@" --no-config --server http://localhost:8080/auth --realm master \
    --client "$KC_BOOTSTRAP_ADMIN_CLIENT_ID" --secret "$KC_BOOTSTRAP_ADMIN_CLIENT_SECRET"
}

update realms/kforms --set "displayName=$1"
update clients/00000000-0000-4000-8000-000000000000 --target-realm kforms --set "baseUrl=$PUBLIC_URL/manage" \
  --set "redirectUris=[\"$PUBLIC_URL/api/sign-in/callback\"]" \
  --set "attributes.\"post.logout.redirect.uris\"=$PUBLIC_URL/"
update realms/master --set internationalizationEnabled=true --set 'supportedLocales=["es","en"]' --set defaultLocale=es
