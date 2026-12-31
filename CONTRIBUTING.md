# Cómo colaborar

Gracias por acercarte a Kadu Forms. Una incidencia que cuenta qué falta, o qué está mal, ya es una colaboración.

## Preparar el equipo

Hacen falta Git, Node.js 24 o posterior, [pnpm](https://pnpm.io/installation) y [Docker](https://docs.docker.com/engine/install/), que
arranca la base de datos y Keycloak (`compose.dev.yaml`):

```bash
pnpm install
pnpm dev                 # la aplicación, en http://127.0.0.1:5173, que cambia mientras escribes
pnpm check               # estilo, tipos, licencias y pruebas: menos de un minuto
pnpm format              # corrige el estilo
```

Para entrar hay tres personas de ejemplo: `ines`, que crea formularios; `marcos`, que no puede crearlos; y `lorena`, que revisa las denuncias. Su contraseña es su nombre de usuario.

Las pruebas en el navegador arrancan el servidor real con la página compilada:

```bash
pnpm exec playwright install --only-shell chromium   # una vez
pnpm test:e2e
```

La instalación se prueba entera, en un directorio vacío:

```bash
pnpm test:install
```

Para la documentación y el resto de comprobaciones hace falta además [uv](https://docs.astral.sh/uv/):

```bash
uvx pre-commit install   # las comprobaciones de cada commit
scripts/check.sh         # las comprobaciones de la integración continua que no necesitan código
scripts/docs.sh          # el sitio de la documentación, en http://127.0.0.1:8000
```

Las capturas de la documentación las hace la propia aplicación, con personas inventadas. Si cambia lo que se ve en alguna, vuelve a
hacerlas y míralas antes de guardarlas:

```bash
pnpm build && node scripts/screenshots.ts
```

## El idioma

Todo lo que se lee está en castellano: la documentación, las incidencias, los cambios, las especificaciones y lo que dice la
aplicación. En inglés está lo técnico: el código, sus comentarios y los nombres de ficheros, ramas, comandos y opciones.

## El proceso

1. **Incidencia.** Se entiende sin ninguna conversación previa. Si hay especificación, sólo el motivo, en dos frases, y un enlace:
   los detalles están en el repositorio y la discusión, en la incidencia. Si no la hay, también qué falta.
2. **Rama**, corta y desde `main`: `<incidencia>-<cambio>`.
3. **Especificación**, si cambia el comportamiento, en `openspec/changes/<cambio>/`: por qué, con hechos; qué cambia y qué no; qué
   se ha descartado, y cómo saber que está terminado. Un cambio grande lleva además un `design.md`.
4. **Primero la prueba.** Se ve fallar, y después se escriben el código y la documentación. Si hay varios pasos, un commit por
   cada uno, que pasa las pruebas de lo que toca. Todos van en el mismo cambio (*pull request*), y lo independiente, en otro.
5. **Pull request.** Su título sigue [Conventional Commits](https://www.conventionalcommits.org/es), porque acaba siendo el mensaje
   del commit y la línea de las notas de la versión. Su descripción lleva `Closes #N`. Si hay que hacer algo para actualizar,
   termina con `BREAKING CHANGE: qué cambia y qué hay que hacer`.
6. **Integración.** Sola, cuando pasan las comprobaciones.

| Tipo | Para qué |
|---|---|
| `feat` | Un comportamiento nuevo |
| `fix` | Corregir un comportamiento |
| `perf`, `refactor` | El mismo comportamiento, con mejor código |
| `docs`, `test`, `ci`, `build`, `chore`, `revert` | Lo demás |

`chore`, `ci`, `docs`, `revert` y `test` no necesitan especificación.

Las especificaciones conservan en inglés las palabras que reconoce la herramienta: los títulos `Requirement` y `Scenario`, los
pasos `GIVEN`, `WHEN` y `THEN`, y `MUST` junto a la obligación.

### Un ejemplo

```bash
gh issue create --title "feat: cerrar un formulario" \
  --body "Quien crea un formulario no puede parar las respuestas cuando se llenan las plazas."   # incidencia 42
git switch --create 42-close-a-form
npx @fission-ai/openspec@2.4.2 new change close-a-form   # y se escriben la propuesta, los escenarios y las tareas
npx @fission-ai/openspec@2.4.2 validate --all --strict
# la prueba que falla, el código y la documentación
npx @fission-ai/openspec@2.4.2 archive close-a-form --yes   # y se escribe el Purpose, si la capacidad es nueva
npx @fission-ai/openspec@2.4.2 validate --all --strict
git add --all && git commit --message "feat: cerrar un formulario"
git push --set-upstream origin HEAD
gh pr create --title "feat: cerrar un formulario" \
  --body "Quien crea un formulario puede dejar de aceptar respuestas en cualquier momento, y volver a aceptarlas. Closes #42"
gh pr merge --auto --squash
```

## La licencia de lo que aportas

Lo que aportas tiene la licencia del proyecto, [Apache 2.0](LICENSE), como dice su apartado 5. No hay que firmar nada.
