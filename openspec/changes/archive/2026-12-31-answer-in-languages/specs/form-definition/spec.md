# form-definition

## ADDED Requirements

### Requirement: Traducciones en la definición

Una definición debe (MUST) poder llevar cualquiera de los textos que lee una persona en otros idiomas, y decir cuáles de ellos se ofrecen a quien responde. Con cada traducción debe (MUST) poder ir lo que decía el original cuando se hizo.

#### Scenario: Un código de idioma que no existe

- **WHEN** se carga una definición con una traducción a `english`
- **THEN** no se admite, y se dice en qué sitio está el error

#### Scenario: Se quita una pregunta que estaba traducida

- **WHEN** la definición conserva la traducción de una pregunta que ya no tiene
- **THEN** el formulario se puede publicar y responder, y ese texto no se ve

#### Scenario: Un idioma que aún no se ofrece

- **GIVEN** un formulario con una traducción al francés a medias, que no se ofrece
- **WHEN** alguien lo abre
- **THEN** no puede elegir el francés, y su navegador no recibe esos textos
