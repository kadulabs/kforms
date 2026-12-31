## ADDED Requirements

### Requirement: Entrar con un enlace

Quien creó un formulario debe (MUST) poder crear un enlace con el que se entra en él, eligiendo antes si deja editar o sólo ver las respuestas. Quien lo abre debe (MUST) entrar con su cuenta, y se queda
en la lista. Se debe (MUST) poder anular para siempre, sin que pierda el acceso quien ya ha entrado.

#### Scenario: Un equipo

- **GIVEN** un enlace para editar el formulario
- **WHEN** lo abre alguien que aún no había entrado con su cuenta
- **THEN** entra con ella, llega al formulario y lee que ya lo puede editar
- **AND** quien lo creó ve en la lista que entró con el enlace

#### Scenario: Ya podía hacer más

- **GIVEN** una persona que edita el formulario
- **WHEN** abre el enlace para ver las respuestas
- **THEN** lo sigue pudiendo editar

#### Scenario: El enlace, anulado

- **WHEN** alguien abre un enlace que se ha anulado
- **THEN** lee que ya no vale, y qué puede hacer
- **AND** quienes entraron con él siguen en la lista

#### Scenario: Quitar a quien entró con él

- **GIVEN** un enlace que sigue valiendo
- **WHEN** quien creó el formulario quita a alguien que entró con él
- **THEN** lee que puede volver a entrar mientras no lo anule

#### Scenario: Todavía es un borrador

- **WHEN** alguien abre el enlace para ver las respuestas de un formulario que no se ha publicado nunca
- **THEN** lee que las podrá ver cuando se publique

### Requirement: Abrirlo a toda la universidad

Quien creó un formulario debe (MUST) poder dejar que vea las respuestas, o que lo edite, cualquiera que entre con su cuenta. Antes se debe (MUST) preguntar, diciendo cuántas respuestas se van a ver.
Quien entra así no debe (MUST NOT) salir en la lista. Se debe (MUST) poder cerrar, y vale desde la siguiente petición.

#### Scenario: Se abre

- **GIVEN** un formulario con 128 respuestas
- **WHEN** quien lo creó elige que las vea toda la universidad
- **THEN** se le pregunta, con cuántas son y los datos personales que pueden llevar
- **AND** si lo confirma, «Personas» lo dice mientras siga abierto

#### Scenario: Se cierra

- **GIVEN** alguien que está viendo las respuestas porque está abierto
- **WHEN** quien lo creó elige «Nada»
- **THEN** no se le pregunta, y esa persona ya no puede abrir otra

#### Scenario: Quien está en la lista puede más

- **GIVEN** un formulario que toda la universidad puede ver y una persona puede editar
- **WHEN** esa persona lo abre
- **THEN** lo puede editar

## MODIFIED Requirements

### Requirement: Dejar de compartirlo

Quien creó el formulario debe (MUST) poder quitar a cualquiera, y deshacerlo si se ha equivocado. Debe (MUST) valer desde la siguiente petición de esa persona. Si sigue entrando por un grupo, o porque
está abierto a toda la universidad, se debe (MUST) decir.

#### Scenario: Tenía la página abierta

- **GIVEN** una persona que está viendo las respuestas
- **WHEN** quien creó el formulario la quita, y ella abre otra
- **THEN** ya no la ve

#### Scenario: Por error

- **WHEN** quien creó el formulario quita a alguien y pulsa «Deshacer»
- **THEN** esa persona vuelve a poder entrar, con el permiso que tenía

#### Scenario: También está en un grupo

- **GIVEN** un formulario compartido con una persona y con un grupo en el que está
- **WHEN** quien creó el formulario quita a la persona
- **THEN** lee que sigue entrando por ese grupo

### Requirement: Dejar el formulario de otra persona

Quien entra en un formulario que no ha creado debe (MUST) poder dejarlo, después de confirmarlo. Si entra sólo por un grupo, debe (MUST) leer por cuál. Si está abierto a toda la universidad, debe (MUST)
poder quitarlo de su lista.

#### Scenario: Ya no le toca

- **WHEN** una persona pulsa «Dejar este formulario» y lo confirma
- **THEN** vuelve a «Mis formularios», y ese ya no está
