#!/bin/bash
# Keycloak imports what is in its directory only if it does not have the realm yet. What is changed later in it is kept.
set -euo pipefail
cd /opt/keycloak
mkdir -p data/import
cp kaduforms/realm/kaduforms-realm.json data/import/
if [ "${DEPLOYMENT:?}" = trial ]; then cp kaduforms/realm/kaduforms-users-0.json data/import/; fi
exec bin/kc.sh "$@" --import-realm
