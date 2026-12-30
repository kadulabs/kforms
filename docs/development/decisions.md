# Decisions

Each one with who took it. What the maintainer approved, only the maintainer changes. The reasons of a change in behaviour are
in its [specification](https://github.com/kadulabs/kforms/tree/main/openspec), and not here.

| # | Decision | Why, and what was discarded |
|---|---|---|
| D1 | **The practices of [dev-with-agents](https://github.com/micaelgallego/dev-with-agents)**, with the options of `dev-with-agents.yaml`; approved by the maintainer (2026-12-30) | Who arrives has to be able to see why each thing changed, and what checked it |
| D2 | **The agent merges when the checks pass**; approved by the maintainer (2026-12-30) | There are tests from the first change. Discarded: the approval of a person for each pull request. A version with something new does need it |
| D3 | **Developed in public, with the licence Apache 2.0**; approved by the maintainer (2026-12-30) | Any university or company can use it, change it and build on it. Libraries under GPL, AGPL or similar are not accepted |
| D4 | **One installation for each university**; approved by the maintainer (2026-12-30) | The data of two universities can never be mixed, and the code is simpler. Discarded: one service for several |
| D5 | **TypeScript in the server and in the browser**; approved by the maintainer (2026-12-30) | The rules of a form run in both places, and have to give the same result. Discarded: Go, which uses less memory and is more stable, because the rules would be written twice |
| D6 | **React, as an application of the browser**; approved by the maintainer (2026-12-30) | More people know it, and it has better pieces for editors. Discarded: Angular, which is more predictable; and rendering in the server, which this does not need |
| D7 | **Fastify**; approved by the maintainer (2026-12-30) | It checks what each route receives and returns, and describes the API from that. Discarded: Express, better known, where all that is added by hand; and Nest, with more layers and with decorators, that Node.js does not run |
| D8 | **PostgreSQL**; approved by the maintainer (2026-12-30) | It keeps the definition of a form as a document and the rest as tables, and Keycloak can use the same server |
| D9 | **Keycloak signs people in, and keeps the passwords**; approved by the maintainer (2026-12-30) | It connects with what each university has, and Kadu Forms keeps no password. Accepted: every installation has one more service, that needs [more than 1 GB of memory](https://www.keycloak.org/high-availability/single-cluster/concepts-memory-and-cpu-sizing) |
| D10 | **A group of the sign-in can create forms**; approved by the maintainer (2026-12-30) | With the account of the university, any student could. Without the option, everybody who signs in can |
| D11 | **English for the code and the documentation, and Spanish for the interface**; approved by the maintainer (2026-12-30) | One language is easier to maintain at the beginning. The text of the interface is apart, so that more languages can be added |
| D12 | **A form can be answered without an account**; approved by the maintainer (2026-12-30) | It is what people expect of a form. Each form decides it |
| D13 | **The scripts of the CI are in Python**, taken from the guide; by the agent (2026-12-30) | They already work, they are not part of the product, and the machines of GitHub have Python. Discarded: writing them again in TypeScript |
