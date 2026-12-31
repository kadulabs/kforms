# publishing

## ADDED Requirements

### Requirement: Los mensajes de los ajustes, en los idiomas del formulario

Quien creó un formulario debe (MUST) poder escribir en cada uno de sus idiomas el mensaje al terminar y el de cuando está cerrado. Deben (MUST) valer desde que se escriben, sin publicar otra versión. Lo que está en un idioma
que no se ofrece no se debe (MUST NOT) enviar a quien responde.

#### Scenario: Cerrado, para quien lee en inglés

- **GIVEN** un formulario cerrado, que se ofrece en inglés, con el mensaje «Hasta septiembre» y su traducción «See you in September»
- **WHEN** alguien que lo lee en inglés abre su dirección
- **THEN** lee «See you in September»

#### Scenario: Sin nada que traducir

- **GIVEN** un formulario en varios idiomas, sin mensaje al terminar
- **WHEN** quien lo creó abre sus ajustes
- **THEN** no ve ningún campo para traducirlo, hasta que lo escribe

#### Scenario: Se borra el original

- **GIVEN** un mensaje en castellano y en inglés
- **WHEN** quien creó el formulario borra el de castellano
- **THEN** nadie lee ninguno de los dos
