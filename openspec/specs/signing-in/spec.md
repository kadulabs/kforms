# signing-in Specification

## Purpose

Cómo entra y sale una persona que gestiona formularios, cuánto dura su sesión, quién puede crear formularios y qué se puede hacer sin
entrar.

## Requirements

### Requirement: Entrar con una cuenta

Una persona debe (MUST) poder entrar con su usuario y su contraseña, o con la cuenta de la universidad si la instalación está conectada. Kadu Forms no debe
(MUST NOT) ver ni guardar la contraseña.

#### Scenario: Entra desde una página que lo necesita

- **GIVEN** una persona que no ha entrado
- **WHEN** abre la dirección de «Mis formularios»
- **THEN** ve la página de entrar
- **AND** cuando escribe bien su usuario y su contraseña, vuelve a «Mis formularios»

#### Scenario: Una dirección de fuera

- **WHEN** alguien entra con un enlace que pide volver a otro servidor
- **THEN** al terminar está en «Mis formularios», y no en ese servidor

#### Scenario: Algo falla al entrar

- **WHEN** el servicio que comprueba las cuentas no responde, o lo que devuelve no es de esa petición
- **THEN** la persona no entra, y ve una página que lo dice y deja volver a intentarlo

### Requirement: La sesión se queda en el servidor

La *cookie* de la sesión no debe (MUST NOT) decir nada de la persona ni estar al alcance del código de la página. La sesión debe (MUST) caducar a las doce
horas. Lo que se guarda en la base de datos no debe (MUST NOT) servir para hacerse pasar por nadie.

#### Scenario: Caduca

- **GIVEN** una persona que entró hace más de doce horas
- **WHEN** abre «Mis formularios»
- **THEN** tiene que volver a entrar

#### Scenario: Una petición desde otra página

- **GIVEN** una persona que ha entrado
- **WHEN** otra página hace que su navegador pida un cambio
- **THEN** se rechaza, y no cambia nada

### Requirement: Salir

Quien ha entrado debe (MUST) poder salir. Al salir se debe (MUST) cerrar también la sesión del servicio que comprueba las cuentas, y en esa pestaña no debe (MUST NOT) quedar nada de lo que leía ni de lo que había empezado a partir de un envío suyo.

#### Scenario: Un ordenador compartido

- **GIVEN** una persona que ha entrado y pulsa «Salir»
- **WHEN** alguien abre después «Mis formularios» en el mismo navegador
- **THEN** tiene que escribir un usuario y una contraseña

#### Scenario: Volver atrás después de salir

- **GIVEN** una persona que ha salido mientras leía las respuestas de un formulario
- **WHEN** alguien pulsa el botón de volver atrás del navegador
- **THEN** no ve esas respuestas

#### Scenario: Cambiar de cuenta

- **GIVEN** una persona que ha empezado otro envío con una copia de uno suyo
- **WHEN** pulsa «Cambiar de cuenta» y entra otra
- **THEN** la segunda ve el formulario en blanco
- **AND** si se había abierto con un enlace que trae respuestas, esas siguen puestas

### Requirement: Quién puede crear formularios

Una opción debe (MUST) decir qué grupo puede crear formularios. Si está vacía, puede cualquiera que entre.

#### Scenario: Fuera del grupo

- **GIVEN** una instalación donde sólo puede crear formularios un grupo
- **WHEN** entra una persona que no está en él
- **THEN** ve sus formularios, y no puede crear

### Requirement: Responder no necesita cuenta

Abrir, rellenar y enviar un formulario no debe (MUST NOT) pedir que se entre, salvo que quien lo creó lo haya decidido. Si el servicio que comprueba las cuentas
no funciona, los que no la piden se deben (MUST) poder seguir respondiendo, y los que sí, también por quien ya había entrado.

#### Scenario: Keycloak está parado

- **WHEN** alguien rellena y envía un formulario que no pide la cuenta
- **THEN** la respuesta llega, y se ve su número

### Requirement: Recuperar la contraseña

Si la instalación puede enviar correos, quien tiene una contraseña de Kadu Forms debe (MUST) poder cambiarla sin saber la anterior, con un enlace que llega a su
correo. La página no debe (MUST NOT) decir si una cuenta existe.

#### Scenario: La ha olvidado

- **GIVEN** una persona que entra con usuario y contraseña
- **WHEN** pide el enlace, lo abre y escribe una contraseña nueva
- **THEN** ha entrado, y la próxima vez vale la nueva

#### Scenario: Una cuenta que no existe

- **WHEN** alguien pide el enlace para un usuario inventado
- **THEN** ve lo mismo que si existiera

#### Scenario: Sin servidor de correo

- **WHEN** la instalación no puede enviar correos
- **THEN** la página de entrar no ofrece recuperar la contraseña

### Requirement: Primero, quién lo pide

El servidor debe (MUST) saber si quien pide algo puede hacerlo antes de leer lo que envía.

#### Scenario: Sin haber entrado

- **WHEN** alguien que no ha entrado envía un fichero grande a una página de gestión
- **THEN** se rechaza sin guardarlo en la memoria

### Requirement: Contraseñas que no se adivinan

Después de varias contraseñas equivocadas seguidas, una cuenta debe (MUST) dejar de admitir más durante un rato, también en la administración de las cuentas. En producción, una contraseña nueva de Kadu Forms debe (MUST) tener al menos doce letras, números o signos, y no ser el usuario ni el correo. Quien administra las cuentas debe (MUST) poder cambiar eso.

#### Scenario: Una contraseña corta

- **GIVEN** una instalación de producción
- **WHEN** alguien escribe una contraseña nueva de ocho letras
- **THEN** no vale, y se le dice cuántas hacen falta

#### Scenario: La universidad decide otra cosa

- **GIVEN** una instalación en la que se ha cambiado en Keycloak cómo tienen que ser las contraseñas
- **WHEN** se arranca otra vez o se pasa a una versión nueva
- **THEN** sigue siendo como lo dejó la universidad
