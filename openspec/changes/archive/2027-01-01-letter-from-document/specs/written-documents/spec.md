# Cambios

## ADDED Requirements

### Requirement: Traer un documento que ya se tiene

Quien edita un formulario debe (MUST) poder traer un documento de Word o un PDF como uno de los que escribe el formulario, con su texto, su negrita y sus listas. Se debe (MUST) leer en el navegador, sin enviarlo a ningún sitio. Si no se puede leer, se debe (MUST) decir por qué y qué hacer.

#### Scenario: Un certificado en un Word

- **GIVEN** un `.docx` titulado «Autorización para viajar»
- **WHEN** quien edita el formulario lo elige en «Documentos»
- **THEN** el formulario tiene un documento más, con ese título y ese texto, abierto para corregirlo

#### Scenario: Un escaneado

- **GIVEN** un PDF que sólo tiene fotos de las páginas
- **WHEN** alguien lo elige
- **THEN** se le dice que no tiene texto y qué puede hacer, y el formulario no cambia

### Requirement: Los datos de sus huecos

En cada hueco del documento que se trae se debe (MUST) poner el dato que le corresponde si está claro cuál es. Si no lo está, o hay dos que valen igual, no se debe (MUST NOT) poner ninguno, y el hueco se queda.

#### Scenario: Está claro

- **GIVEN** un formulario que pregunta el DNI
- **WHEN** se trae un documento que dice «con DNI ________»
- **THEN** en ese sitio está lo que se responda a esa pregunta

#### Scenario: No está claro

- **GIVEN** un formulario que pregunta un teléfono propio y otro de contacto
- **WHEN** se trae un documento que dice «Teléfono: ________»
- **THEN** ahí sigue habiendo un hueco

#### Scenario: La fecha de la firma

- **GIVEN** un formulario que es una solicitud
- **WHEN** se trae un documento que acaba en `En Madrid, a __ de ________ de 20__`
- **THEN** la fecha es la del estado de la solicitud, y queda marcado que se lea cuando se acepte

### Requirement: Rellenar los huecos

Mientras se escribe un documento, se debe (MUST) ver dónde queda un hueco y cuántos hay, y se debe (MUST) poder ir de uno a otro y poner un dato en su lugar, también con el teclado. Un hueco no impide publicar: sale como está, para completarlo a mano.

#### Scenario: De uno en uno

- **GIVEN** un documento con dos huecos
- **WHEN** quien lo escribe pulsa «2 huecos» y elige un dato
- **THEN** el dato está donde estaba el hueco, y el botón dice «1 hueco»

#### Scenario: Escribir uno a mano

- **GIVEN** el texto de un documento
- **WHEN** alguien escribe «Firma: ________»
- **THEN** las rayas son un hueco como los demás

#### Scenario: Algo entre corchetes al publicar

- **GIVEN** un documento que dice «[cargo de quien firma]»
- **WHEN** se va a publicar el formulario
- **THEN** se dice qué queda y en qué documento, y se puede publicar igual
