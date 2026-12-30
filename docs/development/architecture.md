# Architecture

How Kadu Forms is built. It covers the first stage in detail, and the next ones only where they affect something that is
expensive to change later. What it has to do is in the [requirements](requirements.md), and why each piece was chosen, in the
[decisions](decisions.md).

> [!NOTE]
> This is the design agreed on 2026-12-30, before the first code. What is not built yet can change.

## Technology

| Area | Choice | Status |
|---|---|---|
| Language | TypeScript 7, strict mode, on Node.js 26 LTS | Decided (language and runtime) |
| Server | Fastify 5 | Decided |
| Web | React 19, client-side application | Decided |
| Database | PostgreSQL 18 | Decided (engine) |
| Authentication | Keycloak 26 | Decided |
| Licence | Apache 2.0 | Decided |
| Workspace and build | pnpm workspaces, Vite | Proposed |
| Web libraries | React Router (data mode), TanStack Query, TanStack Table, React Aria Components | Proposed |
| API schemas | TypeBox, with Fastify's type provider | Proposed |
| Database access | Kysely, with migrations written in SQL | Proposed |
| Sign-in | `openid-client` | Proposed |
| Tests | Vitest, Playwright | Proposed |
| Reverse proxy | Caddy | Proposed |
| Documentation | [Zensical](https://zensical.org) | Decided |

The list of libraries is closed: adding one is a decision, not a side effect of a task. Libraries under GPL, AGPL or similar licences are not accepted, and the build checks it.

## Overview

```mermaid
flowchart LR
  B[Browser] --> P[Reverse proxy]
  P --> S[Kadu Forms server]
  P --> K[Keycloak]
  S --> D[(PostgreSQL)]
  K --> D
  S --> M[Mail server]
  K -. optional .-> U[University identity provider]
```

- **Kadu Forms server:** one Node.js process. It serves the API and the compiled web application, and sends the pending mail.
- **Keycloak:** signs people in and stores passwords. It has its own database on the same PostgreSQL server.
- **Reverse proxy:** HTTPS and a single public address. A university that already has one can use it instead.

There is one installation per university. No table or screen has a "university" field.

## Code layout

```text
packages/
  core/      Form definition, validation, rules and calculations
  api/       Request and response schemas, shared by server and web
  server/    Fastify application, use cases and database access
  web/       React application: filling in, editor and responses
e2e/         Playwright tests of the whole journey
deploy/      Keycloak realm, and what the containers need
kforms       The script that installs and operates it
```

**Dependency rules.** A build check enforces them.

1. `core` depends on nothing: no Fastify, React, DOM, network or database.
2. `api` depends only on `core`.
3. `server` and `web` depend on `core` and `api`, never on each other.
4. Inside `server`, only `http/` imports Fastify. Routes call use cases, and use cases call the database layer.

Rule 1 lets the same code check an answer in the browser and again in the server. Rule 4 keeps the framework replaceable.

**TypeScript without a build step in the server.** Node.js [runs `.ts` files directly](https://nodejs.org/api/typescript.html), so the code avoids what it cannot run: enums, decorators, parameter properties and path aliases. Node.js does not check types, so `tsc --noEmit` is part of every build.

## Form definition

A form is a JSON document, not a set of tables: pages contain blocks, and blocks contain questions.

- **Format version.** Every definition carries `schemaVersion`. Old definitions are upgraded when they are read, and published versions are never rewritten.
- **Stable identifiers.** Each page, block, question and option has an identifier that never changes. Answers, rules and translations refer to it. The readable name shown in formulas can be renamed without breaking anything (RF-DIS-07).
- **Same format everywhere.** The editor, export, import and the database use the same document (RF-DIS-06).
- **Language.** Every definition states its language from the start. Translations will be stored apart, by identifier, so adding them does not change existing forms.
- **Edits are operations.** The editor changes the definition through small functions in `core` (add, move, update, remove). Undo, redo and automatic saving are built on them.

**Question types** are the first extension point. A type is one module in `core` (properties, checks, empty value, text for exports) and one in `web` (editor card, input, read-only view), both listed in a registry. The built-in types use that same registry.

## Data model

| Table | Contents |
|---|---|
| `users` | Keycloak identifier, name and email. No passwords |
| `sessions` | Server-side sessions |
| `forms` | Address, owner, draft definition, draft revision, current published version, whether it accepts responses |
| `form_versions` | Form, number, definition, who published it and when. Never updated |
| `form_members` | Who can edit a form and who can see its responses |
| `submissions` | Form version, public number, answers, start and submission times, idempotency key, and the user if signed in |
| `outbox` | Mail waiting to be sent, attempts and last error |

- Definitions and answers are stored as `jsonb`. The rest are ordinary columns with constraints.
- Saving a draft sends the revision it started from. If it is not the latest, the server rejects it instead of overwriting someone else's work.
- Mail is written to `outbox` in the same transaction as the submission: a failing mail server never loses a response or its notification.

## Signing in

Based on the backend-for-frontend pattern described in [RFC 10017](https://www.rfc-editor.org/rfc/rfc10017):

1. The server sends the person to Keycloak (OpenID Connect, authorization code with PKCE).
2. Keycloak checks the password, or passes the person on to the university's identity provider (OpenID Connect, SAML, LDAP).
3. The server receives the tokens, creates a session and sets an `HttpOnly` cookie. Tokens never reach the browser.
4. The person returns to the page they asked for.

**Who does what.** Keycloak answers "who is this?". Kadu Forms answers "what can they do?": permissions on forms and responses live in its own database.

**Who can create forms (RF-ADM-05).** A setting names the group whose members can create them. The group comes from the university's sign-in, through Keycloak. If it is not set, everyone who can sign in can create forms.

Kadu Forms speaks only OpenID Connect. Connecting a university's directory is Keycloak configuration, not code.

## Filling in and submitting

1. The browser requests the published version. The server removes anything the person must not see.
2. `core` checks each answer in the browser. The draft is kept in the browser's storage.
3. The browser sends the answers with the form version and an idempotency key.
4. The server checks everything again with the same `core` code, against that version (RNF-03).
5. In one transaction it stores the submission, assigns its number and queues the mail. Repeating the request returns the same number (RF-CUM-18).

**A form that changes while someone fills it in.** The submission is accepted against the version they opened, as long as the form still accepts responses.

**Abuse (RF-CUM-26).** Limits per address and per form, a hidden field and a minimum time. No third-party services, and network addresses are not stored with the response.

## API

- Every route declares what it receives and what it returns. Fastify rejects anything else and [drops undeclared fields](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/) from the response.
- Every route declares the permission it needs. A test fails if one does not, and public routes say so explicitly.
- The OpenAPI description is generated from the same schemas. For now the API is internal and can change without notice.

## Interface text

The interface is in Spanish only for now. Text lives in message files, one per area of `web`, `server` and `core`, never inside components. Adding a language later means adding files, not searching the code.

## Installation

- **One script**, `./kforms`, installs, starts, copies, restores and upgrades it. It only needs Docker, and it brings the
  Compose file of its version.
- **One file of options**, `.env`, written by the installation: public address, name of the university, mail server, sign-in.
  The secrets are generated, and are different in each installation.
- **A trial or a production deployment.** The first question of the installation. A trial has example people and forms, listens
  only on the machine itself, and keeps the emails in place of sending them. It never becomes a production deployment.
- **The database migrations** run when the server starts, in one instance at a time. Each one works with the previous version of
  the server, which goes on for some moments during an upgrade.
- **The initial configuration of Keycloak** is [imported the first time](https://www.keycloak.org/server/importExport), and is not
  touched later.

## Tests

| Level | What it covers |
|---|---|
| `core` | Every question type and check, without a browser or a database |
| `server` | Routes and permissions, against a real PostgreSQL |
| `e2e` | The [journey](requirements.md#the-journey), also with the keyboard only and at mobile size, with automatic accessibility checks |
| `e2e`, upgrade | Install the previous release, add data, upgrade and check that nothing is lost |

## Build order

Each step ends with something that can be used. Filling in comes before the editor, because the editor is the largest piece and needs a definition format that already works.

| Version | Result |
|---|---|
| 0.1 Skeleton | One command starts everything and shows a page. The build runs types, tests, dependency rules and licences |
| 0.2 Definition and checks | `core` describes and checks a form with the first question types |
| 0.3 Fill in and submit | A form loaded from a file can be opened, filled in and submitted without signing in |
| 0.4 Sign in and responses | The owner signs in, sees the responses in a table, opens one and downloads them |
| 0.5 Editor | Forms are created and changed in the browser, with automatic saving and undo |
| 0.6 Publish | Checks, preview, versions, duplicate, import, export and closing |
| 0.7 Finish | Mail, identity of the university, limits against abuse, upgrade test and installation guide |

Each one is published when the maintainer says so. Installing and upgrading are then practised from the beginning, and not only
at the end. 1.0 is the first stage complete.

## Open questions

1. **Which library writes spreadsheets?** The best known one, ExcelJS, has not published a version since 2023. To be compared for 0.4.

## Glossary

The interface is in Spanish and the code in English. These are the pairs.

| Spanish | Code |
|---|---|
| Formulario, página, bloque, pregunta | `form`, `page`, `block`, `question` |
| Dirección | `slug` |
| Borrador, versión | `draft`, `version` |
| Envío, respuesta | `submission`, `answer` |
| Resguardo | `receipt` |
| Quien rellena, diseñador, gestor | `respondent`, `designer`, `manager` |
