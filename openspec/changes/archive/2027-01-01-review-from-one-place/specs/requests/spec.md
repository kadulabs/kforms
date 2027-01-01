# Cambios

## ADDED Requirements

### Requirement: Lo que falta en todos los formularios

Quien puede ver las respuestas de alguna solicitud debe (MUST) tener en una página las que faltan por revisar en todas, primero las que llevan más tiempo esperando. De cada una debe (MUST) leer de qué formulario es, quién la envió si se sabe, cuándo llegó, en qué está y quién se ocupa. Debe (MUST) poder ver sólo las de un formulario. No deben (MUST NOT) salir las de un formulario cuyas respuestas no puede ver.

#### Scenario: Atiende tres formularios

- **GIVEN** tres solicitudes sin revisar, de tres formularios distintos
- **WHEN** alguien que los atiende abre «Por revisar»
- **THEN** están las tres, y la primera es la que llegó antes

#### Scenario: Esperan a que se corrijan

- **GIVEN** una solicitud que alguien tiene que corregir, con cinco días por delante
- **WHEN** quien se lo pidió abre «Por revisar»
- **THEN** no está en la lista, y debajo lee que hay una más que espera
- **AND** vuelve a estar cuando la corrige o se acaba el plazo

#### Scenario: Acaba con las de un formulario

- **GIVEN** que ha resuelto la última de un formulario y queda una en otro
- **WHEN** mira qué puede hacer
- **THEN** hay un botón que lleva a las de los demás formularios

### Requirement: Saber que hay algo por revisar

La cabecera de todas las páginas debe (MUST) decir cuántas solicitudes faltan por revisar, a quien pueda ver las de algún formulario. «Mis formularios» debe (MUST) decir cuántas en cada uno. A quien no tenga ninguno no le debe (MUST NOT) salir nada.

#### Scenario: No ha mirado el correo

- **GIVEN** dos solicitudes que llegaron ayer
- **WHEN** quien las atiende entra a otra cosa
- **THEN** lee arriba que tiene dos por revisar
