# Cambios

## ADDED Requirements

### Requirement: Saber que han corregido lo enviado

Cuando quien revisa una solicitud corrige algo, quien la envió debe (MUST) leer al abrirla qué ponía antes, qué pone ahora y por qué, en el idioma en que respondió. No debe (MUST NOT) leer quién lo ha hecho.

#### Scenario: Le corrigen las noches

- **GIVEN** una solicitud en la que se han cambiado 12 noches por 2
- **WHEN** quien la envió la abre, con su cuenta o con su enlace
- **THEN** lee que la ha corregido quien la revisa, las dos cantidades y el motivo

## MODIFIED Requirements

### Requirement: Lo que se está revisando no cambia

Si se puede cambiar lo enviado, en una solicitud se debe (MUST) poder sólo mientras nadie la haya empezado a revisar ni haya corregido nada de ella. Después debe (MUST) decir que ya no se puede, salvo que se haya pedido que se corrija.

#### Scenario: La empiezan a revisar mientras la cambia

- **GIVEN** alguien que está cambiando una solicitud recibida
- **WHEN** la ponen en revisión, y después pulsa «Enviar»
- **THEN** no cambia nada, y lee que ya no se puede cambiar
