# Cambios

## ADDED Requirements

### Requirement: Los estados de una solicitud en la definición

La definición de una solicitud debe (MUST) poder llevar sus estados propios, cada uno con un identificador, como cuál de los de siempre es, su nombre y qué significa. Sus textos se deben (MUST) poder traducir. Para publicarla, todos deben (MUST) tener nombre, y ninguno igual que otro.

#### Scenario: Se guarda y se vuelve a leer

- **GIVEN** la definición de una solicitud con dos maneras de aceptarla
- **WHEN** se descarga y se crea con ella otro formulario
- **THEN** tiene los mismos estados

#### Scenario: Dos con el mismo nombre

- **GIVEN** dos estados que se llaman «Concedida»
- **WHEN** alguien lo quiere publicar
- **THEN** no puede, y lee cuál está repetido

#### Scenario: El identificador de otro

- **WHEN** se lee una definición con un estado `denied` que es como `accepted`
- **THEN** no vale, y se dice dónde está el error
