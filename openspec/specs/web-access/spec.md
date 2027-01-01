# web-access Specification

## Purpose

Lo que recibe cualquiera al abrir una instalación de Kadu Forms en el navegador, antes de llegar a un formulario: la página de inicio,
qué pasa cuando una dirección no existe y qué no se guarda de quien la visita.

## Requirements

### Requirement: Página de inicio de la universidad

La página de inicio debe (MUST) mostrar el nombre de la universidad, que sale de las opciones de la instalación, y la lista de los
formularios que reciben respuestas y que quien los creó ha querido que salgan, por orden alfabético y con el resumen de cada uno. Está en castellano.

#### Scenario: Alguien abre la instalación

- **GIVEN** una instalación con el nombre «Universidad de Ejemplo»
- **WHEN** alguien abre su dirección
- **THEN** la página y su título llevan «Universidad de Ejemplo»

#### Scenario: Hay formularios

- **WHEN** alguien pulsa un formulario de la lista
- **THEN** se abre ese formulario

#### Scenario: Todavía no hay ninguno

- **GIVEN** una instalación sin formularios que enseñar
- **WHEN** alguien abre su dirección
- **THEN** dice que todavía no hay ninguno

#### Scenario: El servidor no puede dar el nombre

- **WHEN** la página se carga, pero falla la petición del nombre
- **THEN** la página dice que no se ha podido cargar, y ofrece volver a intentarlo

#### Scenario: Falta el nombre

- **WHEN** el servidor arranca sin el nombre de la universidad
- **THEN** no arranca, y el mensaje nombra la opción que falta

### Requirement: Se usa sin ratón, en el móvil y con lector de pantalla

La página de inicio no debe (MUST NOT) incumplir nada del nivel AA de las WCAG 2.2 que pueda encontrar una comprobación automática, ni
necesitar desplazamiento horizontal en una ventana de 320 píxeles de ancho.

#### Scenario: Comprobación automática

- **WHEN** se comprueba la página en una ventana de ordenador y en una de móvil
- **THEN** no hay ningún incumplimiento, y nada es más ancho que la ventana

### Requirement: Direcciones que no existen

Una dirección de la API que no existe debe (MUST) responder 404 en JSON. Cualquier otra debe (MUST) mostrar una página que dice que no
existe, con un camino al inicio.

#### Scenario: Una dirección equivocada

- **WHEN** alguien abre `/does/not/exist`
- **THEN** la página dice que esa dirección no existe, y tiene un enlace al inicio

#### Scenario: Una dirección equivocada de la API

- **WHEN** un programa pide `/api/does-not-exist`
- **THEN** recibe un 404 en JSON

### Requirement: Lo que no dice el registro

El registro del servidor no debe (MUST NOT) tener la dirección de red de quien lo visita, ni lo que va detrás de `?` en la dirección, ni
el contenido de una petición.

#### Scenario: Una petición con datos en su dirección

- **WHEN** llega una petición con `?email=ana@example.org`
- **THEN** el registro tiene su método, su ruta y el resultado, y no tiene ni ese texto ni la dirección de red

### Requirement: Nada de otros servidores

Las páginas no deben (MUST NOT) cargar nada de otros servidores, y al navegador se le debe (MUST) decir que lo rechace.

#### Scenario: Cabeceras de una página

- **WHEN** el navegador recibe una página
- **THEN** su política de seguridad de contenido sólo admite el mismo servidor
- **AND** no deja que otro sitio la muestre dentro de un marco

### Requirement: Dice si funciona

`/healthz` debe (MUST) responder 200 mientras el servidor pueda atender peticiones.

#### Scenario: Funcionando

- **WHEN** un programa pide `/healthz`
- **THEN** recibe un 200

### Requirement: Las páginas de la universidad

Al pie de todas las páginas, también las de los formularios, debe (MUST) haber un enlace a cada una de las páginas que ha dicho la instalación: protección de datos, accesibilidad y aviso legal. Se deben (MUST) abrir en otra pestaña, para no perder lo que se está respondiendo.

#### Scenario: Desde un formulario a medias

- **GIVEN** una instalación con las tres páginas
- **WHEN** alguien que está respondiendo pulsa «Accesibilidad»
- **THEN** se abre en otra pestaña, y el formulario sigue como estaba

#### Scenario: Sólo una

- **GIVEN** una instalación que sólo ha dicho la de protección de datos
- **WHEN** alguien abre cualquier página
- **THEN** al pie está ese enlace, y ninguno más

### Requirement: Página de inicio en el idioma de cada persona

La página de inicio y los avisos de error se deben (MUST) leer en el idioma que ha elegido cada persona o, si no ha elegido, en el primero de su navegador que ofrezca la instalación. Cada formulario de la lista debe (MUST) tener el título y el resumen en el idioma en que se abrirá.

#### Scenario: Con el navegador en inglés

- **GIVEN** un formulario traducido al inglés y otro que no lo está
- **WHEN** alguien con el navegador en inglés abre la página de inicio
- **THEN** la página y el título del primero están en inglés, y el del segundo, como se escribió

#### Scenario: Elegir otro idioma

- **WHEN** esa persona elige el euskera
- **THEN** la página pasa al euskera, y la próxima vez se abre en él

#### Scenario: Una dirección que no existe

- **GIVEN** alguien que ha elegido el catalán
- **WHEN** abre una dirección que no existe
- **THEN** lee en catalán que esa página no existe
