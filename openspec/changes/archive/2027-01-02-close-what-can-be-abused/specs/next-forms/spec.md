# Cambios

## MODIFIED Requirements

### Requirement: Unir los dos envíos

Si en los dos formularios se sabe quién responde, o en ninguno, los dos envíos deben (MUST) quedar unidos, y desde cada uno se debe (MUST) ver el otro. Si uno es anónimo, no se deben (MUST NOT) unir ni llevar ningún dato de uno a otro. Si sólo uno pide la cuenta, no se deben (MUST NOT) unir ni llevar el número. Nadie debe (MUST NOT) poder unir el suyo al de otra persona.

#### Scenario: Ir de una justificación a su ayuda

- **GIVEN** una justificación que se empezó desde una ayuda
- **WHEN** quien gestiona los dos formularios la abre
- **THEN** ve de qué ayuda viene y llega a ella con un enlace

#### Scenario: Quien sólo ve uno de los dos

- **WHEN** alguien que sólo ve las respuestas del segundo formulario abre una
- **THEN** lee el número y el título del primero, sin enlace ni respuestas

#### Scenario: Una encuesta anónima después de un curso

- **GIVEN** una inscripción con nombre y una encuesta anónima que se ofrece después
- **WHEN** alguien responde la encuesta desde su inscripción
- **THEN** la encuesta empieza en blanco, y no queda escrito en ningún sitio de qué inscripción viene

#### Scenario: Con la clave de otra persona

- **WHEN** alguien envía el segundo formulario diciendo que va después de un envío que no es suyo
- **THEN** se guarda sin unir a ninguno

#### Scenario: Buscar por el número del primero

- **WHEN** quien gestiona el segundo formulario busca el número de una ayuda
- **THEN** encuentra lo que se envió después de ella, y en la descarga ese número está en su columna

## ADDED Requirements

### Requirement: Qué se lee del otro formulario

Quien edita el primero y no gestiona el segundo sólo debe (MUST) leer de éste lo que lee quien lo responde. Si está sin publicar, sólo su título.

#### Scenario: Es de otra persona del servicio

- **GIVEN** un formulario que otra persona ha puesto después del suyo, con preguntas para la unidad
- **WHEN** lo abre quien sólo edita el primero
- **THEN** no llegan a su navegador las preguntas de la unidad ni las respuestas correctas
