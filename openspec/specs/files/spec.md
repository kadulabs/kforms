# files Specification

## Purpose

Que quien responde pueda adjuntar los documentos que se le piden sin perder lo que lleva hecho, y que sólo los abra quien tiene que verlos, sin virus conocidos.

## Requirements

### Requirement: Adjuntar ficheros

Quien responde debe (MUST) poder adjuntar uno o varios ficheros, eligiéndolos o arrastrándolos, y debe (MUST) leer antes de elegirlos de qué tipo pueden ser, cuánto pueden ocupar y cuántos
caben. Se debe (MUST) ver cómo va cada uno, y poder quitarlo.

#### Scenario: Adjunta una carta

- **GIVEN** una pregunta que admite un PDF
- **WHEN** alguien elige `carta.pdf`
- **THEN** ve cuánto falta por subir y, al terminar, el nombre y lo que ocupa
- **AND** puede quitarlo y elegir otro

#### Scenario: Adjunta más de los que caben

- **GIVEN** una pregunta que admite tres, y ya hay dos
- **WHEN** alguien elige dos más
- **THEN** sube el primero
- **AND** en la línea del otro lee que ya hay tres

#### Scenario: Vuelve otro día

- **GIVEN** alguien que ha adjuntado un fichero y ha cerrado la página sin enviar
- **WHEN** vuelve en el mismo navegador antes de siete días
- **THEN** el fichero sigue adjunto

### Requirement: Lo que no se admite se dice en su línea

Un fichero que no se puede admitir no se debe (MUST NOT) guardar, y se debe (MUST) decir por qué junto a su nombre. Los programas no se deben (MUST NOT) admitir nunca. El servidor debe (MUST) comprobarlo
también.

#### Scenario: Elige un documento de otro tipo

- **GIVEN** una pregunta que sólo admite PDF
- **WHEN** alguien elige `carta.docx`
- **THEN** lee en su línea que ahí sólo valen PDF
- **AND** no puede pasar de página sin quitarlo

#### Scenario: Elige un programa

- **GIVEN** una pregunta que admite cualquier tipo
- **WHEN** alguien elige `programa.exe`
- **THEN** lee que los programas no se admiten

### Requirement: Mientras sube se puede seguir

Quien responde debe (MUST) poder seguir con otras preguntas mientras un fichero se sube. No se debe (MUST NOT) poder enviar hasta que terminen todos, y se debe (MUST) decir a qué se espera.

#### Scenario: Llega al final antes que el fichero

- **GIVEN** un fichero que todavía se está subiendo
- **WHEN** alguien llega a la revisión
- **THEN** lee que falta terminar con un fichero, y **Enviar** no se puede pulsar
- **AND** cuando termina, se puede

#### Scenario: Se corta la conexión

- **GIVEN** un fichero que se está subiendo
- **WHEN** se corta la conexión
- **THEN** su línea lo dice, y con **Reintentar** se vuelve a subir sin elegirlo otra vez

### Requirement: Todo lo que se sube se mira

Un antivirus debe (MUST) mirar cada fichero antes de que se guarde. Si tiene un virus, o si no se puede mirar, no se debe (MUST NOT) guardar.

#### Scenario: Tiene un virus

- **GIVEN** una instalación con el antivirus
- **WHEN** alguien adjunta un fichero con un virus conocido
- **THEN** lee que tiene un virus y que no se ha guardado
- **AND** en los registros queda el nombre del virus, sin decir quién lo ha subido

#### Scenario: El antivirus no contesta

- **GIVEN** un antivirus que se ha parado
- **WHEN** alguien adjunta un fichero
- **THEN** lee que ahora no se puede mirar, y que lo reintente en unos minutos
- **AND** el resto del formulario se puede seguir respondiendo

### Requirement: Un fichero sólo lo abre quien puede ver la respuesta

Un fichero enviado sólo lo debe (MUST) poder descargar quien puede ver esa respuesta, o quien la envió con su cuenta. Antes de enviarlo no lo debe (MUST NOT) poder descargar nadie. El navegador lo
debe (MUST) guardar, y no abrir.

#### Scenario: Quien gestiona el formulario lo descarga

- **GIVEN** una respuesta con un fichero
- **WHEN** quien gestiona el formulario la abre y pulsa **Descargar**
- **THEN** se guarda en su ordenador, con el nombre que tenía

#### Scenario: Otra persona tiene el enlace

- **GIVEN** el enlace para descargar un fichero
- **WHEN** lo abre alguien que no puede ver esa respuesta
- **THEN** recibe lo mismo que si no existiera

#### Scenario: Pone en su respuesta el fichero de otra

- **GIVEN** un fichero que ya se ha enviado en una respuesta
- **WHEN** alguien envía otra respuesta con su identificador
- **THEN** el servidor no la acepta

### Requirement: Lo que no se envía se borra

Un fichero que no es de ninguna respuesta se debe (MUST) borrar a los siete días, o cuando la persona lo quita. Al borrarse una respuesta se deben (MUST) borrar los suyos.

#### Scenario: No llega a enviar

- **GIVEN** un fichero adjuntado hace más de siete días, y que no se ha enviado
- **WHEN** el servidor hace su limpieza
- **THEN** el fichero ya no está

### Requirement: Nadie llena el disco

El servidor debe (MUST) limitar cuánto sube cada persona que ha entrado con su cuenta, y cuánto se sube desde cada red si no, en diez minutos y en un día. No debe (MUST NOT) guardar desde qué red se ha subido cada fichero.

#### Scenario: Alguien sube sin parar

- **GIVEN** una red que ha subido 3 GB en menos de diez minutos
- **WHEN** sube otro fichero
- **THEN** se rechaza, y se dice que se reintente en unos minutos

#### Scenario: Todo el día

- **GIVEN** una red desde la que hoy se han subido 20 GB
- **WHEN** se sube otro fichero
- **THEN** se rechaza

### Requirement: Cambiar los ficheros de un envío

Donde se puede cambiar lo enviado, se deben (MUST) poder quitar y añadir ficheros. Los que se quitan se deben (MUST) borrar al enviar, y no antes.

#### Scenario: Cambia una foto por otra

- **GIVEN** un envío con dos fotos
- **WHEN** quien lo envió quita una, añade otra y pulsa **Enviar**
- **THEN** la respuesta tiene la que ha dejado y la nueva

### Requirement: Los ficheros, al acabarse el tiempo

En un formulario con tiempo máximo, los ficheros que han terminado de subir se deben (MUST) enviar con lo demás al acabarse el tiempo. El que no ha terminado no se envía.

#### Scenario: Se acaba el tiempo con uno a medias

- **GIVEN** un fichero subido y otro que va por la mitad
- **WHEN** se acaba el tiempo
- **THEN** se envía la respuesta con el primero
