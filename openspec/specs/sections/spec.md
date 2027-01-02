# sections Specification

## Purpose

Las partes de la página de inicio: quién las crea, quién pone formularios en ellas y qué ve quien entra.

## Requirements

### Requirement: Las secciones las crea quien administra

Sólo quien administra la instalación debe (MUST) poder crear una sección, cambiarla o eliminarla. Una sección tiene un nombre, una dirección propia y, si se quiere, para qué es y a quién escribir.

#### Scenario: Una sección nueva

- **GIVEN** alguien que administra
- **WHEN** crea la sección «Servicio de Espacios»
- **THEN** la sección tiene una dirección hecha con su nombre, que puede cambiar

#### Scenario: Quien no administra

- **WHEN** alguien que no administra intenta crear una sección
- **THEN** no puede, y no queda nada guardado

#### Scenario: Dos secciones con la misma dirección

- **WHEN** alguien pone a una sección la dirección de otra
- **THEN** lee que ya la tiene otra, y no se cambia nada

### Requirement: Quién pone formularios en una sección

Quien administra debe (MUST) decidir quién puede poner formularios en cada sección: cualquiera que pueda editar uno, o sólo unas personas y grupos. Al crearla, sólo puede quien administra. A quien deja de poder no se le quita lo que ya había puesto.

#### Scenario: Una persona de la lista

- **GIVEN** una sección en cuya lista está Inés
- **WHEN** Inés abre los ajustes de un formulario suyo
- **THEN** puede elegir esa sección

#### Scenario: Una persona que no está

- **GIVEN** una sección en cuya lista no está Marcos
- **WHEN** Marcos intenta poner en ella un formulario suyo
- **THEN** no la tiene entre las que puede elegir, y el servidor no lo admite

### Requirement: Un formulario está en una sección como mucho

Quien edita un formulario debe (MUST) poder elegir en qué sección de la página de inicio sale, o en ninguna. Sólo se ve en ella si sale en la página de inicio y admite respuestas.

#### Scenario: Elegirla

- **WHEN** alguien marca que su formulario salga en la página de inicio y elige «Servicio de Espacios»
- **THEN** el formulario sale en esa sección, y no entre los demás

#### Scenario: Una copia

- **GIVEN** un formulario que está en una sección
- **WHEN** alguien lo copia
- **THEN** la copia no está en ninguna

### Requirement: La página de inicio por secciones

La página de inicio debe (MUST) agrupar los formularios por sección, con los que no tienen ninguna al final. Una sección sin nada que esa persona pueda abrir no sale. Con más de diez formularios se debe (MUST) poder buscar, sin contar tildes ni mayúsculas.

#### Scenario: Con secciones

- **GIVEN** dos formularios en «Movilidad» y uno sin sección
- **WHEN** alguien abre la página de inicio
- **THEN** ve «Movilidad» con sus dos formularios, y después el otro

#### Scenario: Una sección con muchos

- **GIVEN** una sección con doce formularios
- **WHEN** alguien abre la página de inicio
- **THEN** ve los cinco primeros y un enlace para ver los doce

#### Scenario: Buscar por el servicio

- **GIVEN** una página de inicio con más de diez formularios
- **WHEN** alguien escribe «movilidad»
- **THEN** ve los de esa sección y los que dicen esa palabra

### Requirement: La página de una sección

Cada sección debe (MUST) tener una página pública con su nombre, para qué es, a quién escribir y todos sus formularios. Si cambia su dirección, las que ha tenido antes deben (MUST) seguir llevando a ella.

#### Scenario: Una dirección antigua

- **GIVEN** una sección que ha cambiado de dirección
- **WHEN** alguien abre la de antes, que estaba en un cartel
- **THEN** llega a la sección

#### Scenario: Sin formularios

- **GIVEN** una sección sin ningún formulario abierto
- **WHEN** alguien abre su dirección
- **THEN** lee que ahora no hay ninguno, y a quién escribir si la sección lo dice

### Requirement: Sacar un formulario y eliminar una sección

Quien administra debe (MUST) poder sacar de una sección cualquiera de sus formularios, y eliminarla. Los formularios siguen como estaban, sin sección, y la dirección deja de servir.

#### Scenario: Eliminar una sección con formularios

- **GIVEN** una sección con dos formularios abiertos
- **WHEN** quien administra la elimina
- **THEN** los dos siguen recibiendo respuestas y salen en la página de inicio sin sección
