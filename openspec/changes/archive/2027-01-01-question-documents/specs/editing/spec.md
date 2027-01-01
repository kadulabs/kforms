# Cambios

## ADDED Requirements

### Requirement: Dar un documento

Quien edita un formulario debe (MUST) poder añadir documentos a una pregunta o a un bloque, cambiar el fichero de uno y quitarlo. Cada uno empieza con un título sacado del nombre de su fichero.

#### Scenario: Añadir un modelo

- **GIVEN** una pregunta que pide una carta
- **WHEN** alguien añade «modelo_de_carta.docx»
- **THEN** pone «Modelo de carta», con el foco en ese campo para cambiarlo, y en el centro se ve como lo verá quien responde

#### Scenario: Ha salido otro modelo

- **GIVEN** una pregunta con un documento que se llama «Modelo de carta»
- **WHEN** alguien cambia su fichero
- **THEN** sigue llamándose igual, y quien abre el formulario descarga el nuevo cuando se publica

#### Scenario: Un fichero que no se puede dar

- **GIVEN** un fichero que es un programa, que está vacío o que pesa más de 10 MB
- **WHEN** alguien lo elige
- **THEN** dice por qué no vale, y los demás documentos siguen ahí

### Requirement: Los documentos también se miran

Un documento debe (MUST) pasar por el antivirus antes de guardarse. En una instalación de producción sin antivirus no se pueden añadir, y el editor no ofrece hacerlo.

#### Scenario: Un documento con un virus

- **GIVEN** un documento con un virus
- **WHEN** alguien lo añade a una pregunta
- **THEN** no se guarda, y dice que tiene un virus
