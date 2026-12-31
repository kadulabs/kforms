# Keycloak, prepared for Kadu Forms: it starts sooner, it writes nothing in its files, and it has inside its realm and how
# the page to sign in looks. It is built from the root of the repository, because it uses the styles of the application.
FROM quay.io/keycloak/keycloak:26.8.4@sha256:d6fa62cdbf02f731d58ecc23d26dc90d3696a7bd839d6452189ad19b454bb165 AS base
# It is alone: it has nobody to share its memory with.
ENV KC_CACHE=local
ENV KC_DB=postgres KC_HEALTH_ENABLED=true KC_HTTP_RELATIVE_PATH=/auth KC_HTTP_MANAGEMENT_RELATIVE_PATH=/

FROM base AS build
RUN /opt/keycloak/bin/kc.sh build

FROM base
COPY --from=build /opt/keycloak/lib/quarkus /opt/keycloak/lib/quarkus
COPY deploy/keycloak/login /opt/keycloak/themes/kaduforms/login
COPY deploy/keycloak/email /opt/keycloak/themes/kaduforms/email
COPY packages/web/src/styles /opt/keycloak/themes/kaduforms/login/resources/shared
COPY deploy/keycloak/realm /opt/keycloak/kaduforms/realm
COPY --chmod=755 deploy/keycloak/start.sh deploy/keycloak/apply-options.sh /opt/keycloak/kaduforms/
ENTRYPOINT ["/opt/keycloak/kaduforms/start.sh"]
CMD ["start", "--optimized"]
