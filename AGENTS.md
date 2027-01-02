# Instrucciones para los agentes que programan

Con Kadu Forms, cualquier unidad de una universidad crea formularios sin programar, los comparte y gestiona las respuestas.

Lee [los requisitos](docs/development/requirements.md) y [la arquitectura](docs/development/architecture.md) antes de proponer un
cambio. El proceso está en [CONTRIBUTING.md](CONTRIBUTING.md), y cómo se reparte el trabajo con la persona responsable, en
[docs/development/process.md](docs/development/process.md).

## Reglas que no se rompen

- **En castellano, todo lo que se lee:** documentación, incidencias, *pull requests*, commits, especificaciones, textos de la
  interfaz y del instalador. **En inglés, lo técnico:** código, comentarios, registro del servidor, y nombres de ficheros, ramas,
  comandos y opciones. Los textos de la interfaz van en ficheros de mensajes, nunca dentro de los componentes.
- **Para cualquier universidad.** Ninguna referencia a una concreta, ni a sus personas, máquinas o direcciones. En los ejemplos,
  `example.org` y `192.0.2.0/24`. Si falla la comprobación de contenido, quita el texto y no intentes adivinar el término.
- **Las respuestas de las personas no salen** en registros, errores, métricas ni ejemplos: son datos personales.
- **Ningún secreto** en el repositorio, tampoco los de desarrollo: se generan, o se leen de un `.env` ignorado.
- **Nada se publica, se borra ni se paga** sin la persona responsable. Integrar un cambio no es publicar.
- **La lista de bibliotecas está cerrada.** Añadir una es una decisión, con su motivo y su licencia.

## Cómo se trabaja

- Escribe primero la prueba, y comprueba que falla por lo que tiene que fallar.
- Escribe para quien no ha leído tu conversación con la persona responsable. Los motivos, las medidas y lo descartado van en la
  especificación, y la incidencia la enlaza. Sin especificación, la incidencia se entiende sola.
- Un *pull request* por cambio, con un commit por paso. Lo independiente va en otro.
- Commits y *pull requests* sin `Generated with`, `Co-Authored-By` ni la dirección de la sesión: su autor ya dice que es un bot.
- Mientras escribes, pasa las pruebas de lo que tocas. La integración continua las pasa todas al final, y decide.
- Consulta la documentación de la versión fijada de cada componente, y no la memoria.
- Fija las versiones: las imágenes por su resumen (*digest*) y las acciones de GitHub por su commit.
- En desarrollo, publica los puertos en `127.0.0.1`. Docker se salta el cortafuegos de la máquina.

## Poca actividad en GitHub

- Tres o cuatro *pull requests* al día, con los cambios agrupados, y una sola sesión escribiendo en este repositorio.
- No preguntes en bucle si han acabado las comprobaciones. Si GitHub avisa de un límite, para y díselo a la persona responsable.

## Comandos

```bash
export GH_TOKEN=$(scripts/github_app.sh token kadulabs/kforms)   # la sesión del agente en GitHub, cada hora
pnpm check                                                       # estilo, tipos, licencias y pruebas
pnpm test:e2e                                                    # las pruebas en el navegador, con el servidor real
pnpm test:install                                                # construye la imagen, la instala y la prueba, con Docker
pnpm build && node scripts/screenshots.ts                        # las capturas de la documentación, si cambia lo que enseñan
node scripts/speed.ts                                            # cuánto tardan las páginas de gestión con 20 000 respuestas
scripts/check.sh                                                 # las comprobaciones que no necesitan código
scripts/docs.sh                                                  # el sitio de la documentación, mientras se escribe
```
