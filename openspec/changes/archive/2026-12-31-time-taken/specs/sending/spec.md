# sending

## ADDED Requirements

### Requirement: Cuándo se empezó lo dice el reloj del servidor

El navegador debe (MUST) decir cuánto hace que se abrió el formulario, y no a qué hora. Abrirlo sin enviar nada no debe (MUST NOT) dejar ningún rastro en el servidor.

#### Scenario: Se deja a medias

- **GIVEN** alguien que abre un formulario, escribe algo y cierra la página
- **WHEN** vuelve al día siguiente y lo envía
- **THEN** la respuesta consta como empezada el día anterior

#### Scenario: Un reloj que va mal

- **GIVEN** un ordenador con la hora mal puesta
- **WHEN** se envía una respuesta desde él
- **THEN** la hora a la que consta como empezada es anterior a la de su envío
