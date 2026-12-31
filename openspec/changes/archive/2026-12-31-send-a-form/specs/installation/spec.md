## ADDED Requirements

### Requirement: La base de datos viene incluida

La instalación debe (MUST) traer su base de datos, con una contraseña propia que se genera al instalar. La base de datos no debe (MUST NOT)
escuchar fuera de los contenedores.

#### Scenario: Parar y arrancar

- **GIVEN** una instalación con una respuesta guardada
- **WHEN** se quita sin `--data` y se vuelve a arrancar
- **THEN** la respuesta sigue guardada

#### Scenario: La base de datos no responde

- **WHEN** la base de datos deja de funcionar
- **THEN** `./kforms status` dice que el servidor no está bien
- **AND** cuando se puede arrancar otra vez, `./kforms start` lo deja funcionando
