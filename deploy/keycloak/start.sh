#!/bin/bash
# Keycloak imports what is in its directory only if it does not have the realm yet. What is changed later in it is kept.
set -euo pipefail
cd /opt/keycloak
mkdir -p data/import
cp kaduforms/realm/kaduforms-realm.json data/import/
# What a password has to be, when it is not the one of the university. The ones of the people of a trial are their names.
export PASSWORD_POLICY='length(12) and notUsername(undefined) and notEmail(undefined)'
if [ "${DEPLOYMENT:?}" = trial ]; then
  cp kaduforms/realm/kaduforms-users-0.json data/import/
  PASSWORD_POLICY=
fi
exec bin/kc.sh "$@" --import-realm
