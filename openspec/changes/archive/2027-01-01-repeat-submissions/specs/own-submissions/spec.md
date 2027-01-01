# Cambios

## ADDED Requirements

### Requirement: Repetir un envío

Desde un envío propio se debe (MUST) poder empezar otro con las mismas respuestas, si su formulario lo admite. Quien responde debe (MUST) saber cuántas de cada página son las de la otra vez, y poder cambiarlas o empezar en blanco. El envío de antes no debe (MUST NOT) cambiar.

#### Scenario: El préstamo de cada mes

- **GIVEN** alguien que pidió material el mes pasado
- **WHEN** abre ese envío, pulsa **Hacer otra parecida**, cambia la fecha y envía
- **THEN** hay un envío nuevo con su número, y el de antes está como estaba

#### Scenario: Tenía otra a medias

- **GIVEN** alguien que empezó a rellenar ese formulario y no lo ha enviado
- **WHEN** pulsa **Hacer otra parecida**
- **THEN** se le pregunta antes, y si no quiere encuentra la suya como la dejó

#### Scenario: Prefiere empezar en blanco

- **WHEN** alguien que ha empezado con una copia pide borrar lo que ha escrito, y lo confirma
- **THEN** el formulario está en blanco

### Requirement: Lo que no se repite

Al repetir un envío no se deben (MUST NOT) copiar sus ficheros, lo que se aceptó ni lo que el formulario ya no admite.

#### Scenario: Las bases

- **GIVEN** un envío con un fichero, en el que se aceptaron unas bases
- **WHEN** quien lo envió hace otro parecido
- **THEN** tiene que adjuntar un fichero y aceptar las bases, y lo demás está respondido

### Requirement: Cuándo se puede repetir

No se debe (MUST NOT) ofrecer repetir un envío si no se podría enviar otro, si cada respuesta tiene un tiempo máximo ni si es un cuestionario.

#### Scenario: Sólo una por persona

- **GIVEN** un formulario que admite una respuesta por persona
- **WHEN** alguien abre la suya
- **THEN** la lee, y no se le ofrece hacer otra

#### Scenario: Ha terminado el plazo

- **GIVEN** un envío de un formulario que se ha cerrado
- **WHEN** quien lo envió lo abre
- **THEN** lo lee, y no se le ofrece hacer otro
