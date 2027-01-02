# installation Specification

## Purpose

Cómo alguien con una máquina que sólo tiene Docker instala Kadu Forms a nombre de su universidad, cambia sus opciones, lo arranca, lo para
y lo quita, sin leer su código.

## Requirements

### Requirement: Un solo comando lo instala

En un directorio vacío donde sólo está el guion, `./kaduforms install` debe (MUST) dejar Kadu Forms funcionando y decir su dirección. Sólo
debe (MUST) necesitar Docker.

#### Scenario: De prueba

- **WHEN** alguien ejecuta `./kaduforms install DEPLOYMENT=trial` en un directorio vacío
- **THEN** termina sin errores y dice la dirección
- **AND** la página de inicio está en esa dirección

#### Scenario: Pregunta lo que necesita

- **WHEN** alguien ejecuta `./kaduforms install` sin opciones en un terminal
- **THEN** pregunta si la instalación es de prueba o de producción
- **AND** si es de producción, pregunta el nombre de la universidad y la dirección

#### Scenario: Lo ejecuta otro programa

- **WHEN** se ejecuta sin terminal y falta una opción que no tiene valor por defecto
- **THEN** no pregunta, termina con un error que nombra la opción y no instala nada

#### Scenario: Ya está instalado

- **WHEN** alguien ejecuta `./kaduforms install` donde ya está instalado
- **THEN** no cambia nada, y dice cómo cambiar las opciones

### Requirement: De prueba o de producción

Una instalación debe (MUST) ser de prueba o de producción, y no debe (MUST NOT) pasar de una a otra. La de prueba sólo debe (MUST)
escuchar en la propia máquina.

#### Scenario: Una de prueba no escucha en la red

- **WHEN** se instala una de prueba con una dirección que no es de la propia máquina
- **THEN** se rechaza, y no se instala nada

#### Scenario: De prueba a producción

- **WHEN** alguien cambia `DEPLOYMENT` en una instalación y la arranca
- **THEN** se rechaza, y lo que estaba funcionando sigue

### Requirement: Opciones comprobadas

Las opciones deben (MUST) estar en un solo fichero, `.env`, cada una con su explicación. Se debe (MUST) comprobar todo antes de cambiar
nada, y el mensaje de un error debe (MUST) nombrar la opción. El fichero sólo lo debe (MUST) poder leer su dueño.

#### Scenario: Cambiar una opción

- **WHEN** alguien ejecuta `./kaduforms start INSTITUTION_NAME="Universitat d'Exemple"`
- **THEN** la página de inicio lleva el nombre nuevo
- **AND** las demás líneas de `.env` son las mismas, también los comentarios que haya escrito esa persona

#### Scenario: Un valor equivocado

- **WHEN** alguien da a una opción un valor que no puede tener
- **THEN** el mensaje nombra la opción y dice qué puede ser
- **AND** `.env` y lo que está funcionando siguen igual

### Requirement: Producción con HTTPS

Una instalación de producción debe (MUST) tener una dirección que empiece por `https://`, y decir al navegador que vuelva siempre así. Debe (MUST) conseguir su certificado sola o, si se le dice que hay otro proxy delante, escuchar sin él. Entonces sólo debe (MUST) creer a ese proxy cuando dice quién hace cada petición.

#### Scenario: Una dirección sin HTTPS

- **WHEN** se instala una de producción con una dirección que empieza por `http://`
- **THEN** se rechaza, y no se instala nada

#### Scenario: Detrás de otro proxy

- **WHEN** se instala con `HTTPS=external`
- **THEN** responde sin certificado en un puerto de la propia máquina
- **AND** no usa los puertos 80 y 443

#### Scenario: El proxy está en otra máquina

- **WHEN** se elige escuchar en una dirección a la que llegan otras máquinas, sin decir la del proxy
- **THEN** se rechaza, y el mensaje nombra la opción que falta

#### Scenario: Alguien se hace pasar por el proxy

- **GIVEN** una instalación detrás de un proxy que está en otra máquina
- **WHEN** una tercera máquina envía una petición que dice venir de otra red
- **THEN** cuenta como suya, y no como de esa red

### Requirement: Parar y quitar

`./kaduforms stop` debe (MUST) pararlo sin borrar nada. `./kaduforms uninstall` debe (MUST) quitar además los contenedores, y conservar las
opciones y los datos. Sólo con `--data`, y después de que la persona lo confirme, los debe (MUST) borrar.

#### Scenario: Quitarlo con sus datos

- **WHEN** alguien ejecuta `./kaduforms uninstall --data` y escribe `sí`
- **THEN** no queda ningún contenedor, red, volumen ni fichero de la instalación, salvo el guion

#### Scenario: Una duda en el último momento

- **WHEN** la persona escribe cualquier otra cosa
- **THEN** no se borra nada

### Requirement: Cerrado de partida

Cada servicio debe (MUST) funcionar sin los privilegios que no necesita, sin escribir en sus propios ficheros y con una imagen que no
puede cambiar. Sólo la entrada debe (MUST) escuchar fuera.

#### Scenario: Lo que dice el fichero de Compose

- **WHEN** se lee el fichero de Compose que se publica
- **THEN** todos los servicios renuncian a sus capacidades, no pueden ganar otras y son de sólo lectura
- **AND** toda imagen que no es del proyecto lleva su resumen (*digest*)
- **AND** sólo la entrada publica puertos

### Requirement: Una instalación de prueba tiene ejemplos

Una instalación de prueba debe (MUST) tener formularios de ejemplo, que se pueden rellenar nada más instalarla, y personas de ejemplo para entrar. Una de
producción no los debe (MUST NOT) tener.

#### Scenario: Recién instalada

- **WHEN** alguien instala una de prueba y abre su dirección
- **THEN** ve una lista con los formularios de ejemplo

#### Scenario: Entrar en una de prueba

- **WHEN** alguien entra como la persona de ejemplo que crea formularios
- **THEN** los formularios de ejemplo son suyos

#### Scenario: En producción

- **WHEN** alguien instala una de producción
- **THEN** no hay ningún formulario

### Requirement: La base de datos viene incluida

La instalación debe (MUST) traer su base de datos, con una contraseña propia que se genera al instalar. La base de datos no debe (MUST NOT)
escuchar fuera de los contenedores.

#### Scenario: Parar y arrancar

- **GIVEN** una instalación con una respuesta guardada
- **WHEN** se quita sin `--data` y se vuelve a arrancar
- **THEN** la respuesta sigue guardada

#### Scenario: La base de datos no responde

- **WHEN** la base de datos deja de funcionar
- **THEN** `./kaduforms status` dice que el servidor no está bien
- **AND** cuando se puede arrancar otra vez, `./kaduforms start` lo deja funcionando

### Requirement: Las cuentas vienen incluidas

La instalación debe (MUST) traer el servicio que comprueba las cuentas, en la misma dirección que Kadu Forms y con su propia base de datos. Sus contraseñas
se deben (MUST) generar al instalar. Lo que se cambie en él no se debe (MUST NOT) perder al parar, al arrancar ni al cambiar las opciones.

#### Scenario: Una cuenta que se ha creado

- **GIVEN** una instalación en la que se ha añadido una persona
- **WHEN** se para, se quita sin borrar los datos y se vuelve a arrancar
- **THEN** esa persona puede entrar

#### Scenario: Nadie de ejemplo en producción

- **WHEN** se instala una de producción
- **THEN** no hay ninguna persona de ejemplo

### Requirement: El servidor de correo

La instalación debe (MUST) poder enviar correos con el servidor de la universidad, con su dirección, su remitente y, si hacen falta, un usuario y una contraseña.
Sin él, todo lo demás debe (MUST) funcionar. Una contraseña no se debe (MUST NOT) enviar sin cifrar.

#### Scenario: Comprobar que funciona

- **WHEN** quien instala ejecuta `./kaduforms try-email` con una dirección
- **THEN** llega un correo de prueba o se dice por qué no

#### Scenario: Falta el remitente

- **WHEN** se da un servidor de correo sin decir desde qué dirección se envía
- **THEN** se rechaza, y no cambia nada

### Requirement: El buzón de las solicitudes por correo

Con un servidor IMAP, una dirección y una contraseña, o una aplicación registrada en lugar de la contraseña, la instalación debe (MUST) leer las solicitudes que lleguen por correo. Sin cifrar la conexión no se debe (MUST NOT) enviar la contraseña. Un comando debe (MUST) decir si entra en el buzón o por qué no puede, sin cambiar nada en él.

#### Scenario: La contraseña está mal

- **GIVEN** una instalación con la contraseña del buzón mal escrita
- **WHEN** se ejecuta `./kaduforms try-inbox`
- **THEN** dice que el servidor no la acepta, y qué opciones hay que revisar

#### Scenario: Falta el servidor que envía

- **GIVEN** unas opciones con un buzón y sin servidor de correo
- **WHEN** se arranca con ellas
- **THEN** no cambia nada, y dice que hace falta para contestar a quien escribe

#### Scenario: El buzón deja de contestar

- **GIVEN** una instalación que lee un buzón
- **WHEN** su servidor no contesta durante una hora
- **THEN** todo lo demás funciona, y al volver llegan las solicitudes que estaban esperando

### Requirement: Los correos de una de prueba

Una instalación de prueba no debe (MUST NOT) enviar ningún correo fuera. Los que enviaría se deben (MUST) poder leer en ella.

#### Scenario: Un aviso

- **GIVEN** una instalación de prueba donde se avisa a una persona de ejemplo
- **WHEN** alguien envía una respuesta
- **THEN** el aviso se puede leer en `/mail`

#### Scenario: Los correos, en producción

- **WHEN** se abre `/mail` en una de producción
- **THEN** es una página que no existe

### Requirement: Poner el color y el logotipo

Quien instala debe (MUST) poder poner, cambiar y quitar el color y el logotipo de la universidad sin parar el servicio más que lo que tarda en arrancar. Lo que no
se puede usar se debe (MUST) rechazar diciendo por qué, y lo que había debe (MUST) seguir igual.

#### Scenario: Un logotipo

- **GIVEN** una instalación que está funcionando
- **WHEN** quien instala ejecuta `./kaduforms logo` con un fichero SVG o PNG
- **THEN** se ve en cuanto alguien abre una página, sin arrancar otra vez

#### Scenario: Un fichero que no vale

- **WHEN** el fichero es una fotografía en JPEG, pesa demasiado o no es una imagen
- **THEN** se dice por qué no vale y qué hacer
- **AND** el logotipo que había sigue puesto

#### Scenario: Quitarlo

- **WHEN** quien instala ejecuta `./kaduforms logo --none`
- **THEN** vuelve a verse el nombre escrito

#### Scenario: Un color mal escrito

- **WHEN** quien instala dice que el color es `granate`
- **THEN** se rechaza con un ejemplo de cómo se escribe, y no cambia nada

### Requirement: Guardar una copia

Un comando debe (MUST) guardar en un solo fichero todo lo necesario para tener la misma instalación otra vez, sin pararla. Ese fichero sólo lo debe (MUST) poder leer
quien lo crea.

#### Scenario: Mientras se usa

- **GIVEN** una instalación que está recibiendo respuestas
- **WHEN** quien instala ejecuta `./kaduforms backup`
- **THEN** dice en qué fichero está la copia
- **AND** nadie nota nada

#### Scenario: Está parada

- **WHEN** quien instala hace la copia con la instalación parada
- **THEN** se hace igual, y la instalación sigue parada

#### Scenario: No se puede hacer

- **WHEN** no se puede terminar la copia
- **THEN** el comando falla, y no deja un fichero a medias que parezca bueno

### Requirement: Recuperar una copia

Un comando debe (MUST) dejar la instalación como estaba en una copia: opciones, versión, formularios, respuestas, cuentas y logotipo. Antes debe (MUST) preguntar, si
hay algo que se vaya a perder.

#### Scenario: En la misma máquina

- **GIVEN** una copia, y cambios hechos después
- **WHEN** quien instala la recupera y dice que sí
- **THEN** está lo que había en la copia, y no los cambios

#### Scenario: En otra máquina

- **GIVEN** un directorio donde sólo están el guion y una copia
- **WHEN** quien instala la recupera
- **THEN** funciona, con todo lo que había en la copia

#### Scenario: Un fichero roto

- **WHEN** el fichero no es una copia, o está incompleto
- **THEN** se dice, y lo que había sigue funcionando

#### Scenario: De otro tipo

- **WHEN** se intenta recuperar la copia de una de prueba sobre una de producción
- **THEN** se rechaza, y no cambia nada

### Requirement: Pasar a una versión nueva

Un comando debe (MUST) pasar la instalación a la versión del guion sin perder formularios ni respuestas. Antes debe (MUST) guardar una copia. Pasar a una versión
anterior se debe (MUST) rechazar.

#### Scenario: Una versión nueva

- **GIVEN** una instalación con respuestas
- **WHEN** quien instala pone el guion nuevo y ejecuta `./kaduforms upgrade`
- **THEN** funciona la versión nueva, con las mismas opciones, formularios, respuestas y cuentas
- **AND** hay una copia de justo antes

#### Scenario: La nueva no arranca

- **WHEN** la versión nueva no arranca
- **THEN** se dice con qué comando se vuelve a la anterior

#### Scenario: Ya está

- **WHEN** la instalación ya tiene la versión del guion
- **THEN** se dice, y no cambia nada

### Requirement: La hora de la universidad

Quien instala debe (MUST) poder decir en qué zona horaria está la universidad. Es la de las fechas que escribe el servidor, como las de los correos.

#### Scenario: En otra zona

- **GIVEN** una instalación con la zona horaria de Canarias
- **WHEN** alguien recibe la copia de lo que ha enviado a las 9:00 de allí
- **THEN** en el correo pone las 9:00

### Requirement: El antivirus viene incluido

Una instalación de producción debe (MUST) traer el antivirus sin que haya que prepararlo, y se debe (MUST) poder quitar y volver a poner con una opción. Una de prueba no lo debe (MUST NOT) arrancar si no
se pide.

#### Scenario: Instala en producción

- **GIVEN** una máquina con 2 GB de memoria libre
- **WHEN** alguien instala en producción sin decir nada del antivirus
- **THEN** los ficheros que se adjuntan se miran

#### Scenario: No tiene memoria para él

- **GIVEN** una instalación con el antivirus
- **WHEN** quien la administra usa `./kaduforms start ANTIVIRUS=no`
- **THEN** el antivirus se para y deja libre su memoria
- **AND** lo demás sigue funcionando

### Requirement: El máximo de cada fichero

Quien administra la instalación debe (MUST) poder decir cuánto puede ocupar cada fichero, hasta 100 MB. Ningún formulario debe (MUST NOT) admitir más.

#### Scenario: Baja el máximo

- **GIVEN** un formulario que admite ficheros de 50 MB
- **WHEN** quien administra pone `LARGEST_FILE=10`
- **THEN** quien responde lee que el máximo son 10 MB, y uno mayor no se admite

### Requirement: Los ficheros, en la copia de seguridad

La copia de seguridad debe (MUST) llevar los ficheros adjuntos, y al recuperarla se deben (MUST) poder descargar.

#### Scenario: Recupera una copia con ficheros

- **GIVEN** una copia de una instalación con ficheros adjuntos
- **WHEN** alguien la recupera en otra máquina
- **THEN** cada respuesta tiene los suyos

### Requirement: Impedir que se eliminen respuestas

Quien administra la instalación debe (MUST) poder impedir que se eliminen respuestas, con una opción. Al principio se deben (MUST) poder eliminar.

#### Scenario: Hay que conservarlas

- **GIVEN** una instalación con `DELETE_SUBMISSIONS=no`
- **WHEN** quien creó un formulario abre una respuesta, o los ajustes
- **THEN** no hay ningún botón para eliminar, y en Ajustes lee que la universidad no lo permite
- **AND** el servidor rechaza una petición preparada a mano

### Requirement: El máximo de invitaciones

Quien instala debe (MUST) poder decidir a cuántas personas puede invitar cada una en un día, entre todos sus formularios. Si no lo decide, son 2000.

#### Scenario: Se pasa

- **GIVEN** una instalación en la que se puede invitar a 100 personas al día
- **WHEN** alguien que ya ha invitado a 80 quiere invitar a otras 30
- **THEN** lee que hoy sólo puede enviar 20, y no se envía ninguna

### Requirement: Quién administra los formularios

Quien instala debe (MUST) poder decir los correos de quienes revisan las denuncias, y a cuál se escribe con dudas. Sin los primeros no se debe (MUST NOT) ofrecer avisar. Sólo debe (MUST) administrar quien entra con uno de esos correos, comprobado por Keycloak.

#### Scenario: Una instalación nueva

- **GIVEN** una instalación de producción en la que no se ha dicho quién administra
- **WHEN** alguien abre un formulario
- **THEN** al pie no pone nada de avisar

#### Scenario: Un correo sin comprobar

- **GIVEN** una cuenta en la que alguien ha escrito el correo de quien administra, sin comprobarlo
- **WHEN** entra con ella
- **THEN** no ve las denuncias

### Requirement: Decir las páginas de la universidad

Quien instala debe (MUST) poder decir la dirección de las páginas de protección de datos, accesibilidad y aviso legal. Las tres se pueden dejar en blanco. Lo que no es la dirección de una página web se debe (MUST) rechazar antes de cambiar nada.

#### Scenario: Una dirección que no lo es

- **GIVEN** una instalación en marcha
- **WHEN** quien la instaló pone `PRIVACY_URL=example.org/datos`, sin `https`
- **THEN** lee que esa opción está mal y cómo se escribe
- **AND** la instalación sigue como estaba

### Requirement: Qué hacer después de instalar

Al terminar de instalar se debe (MUST) decir lo siguiente que hace falta: en producción, dónde se añaden las cuentas, con qué usuario y en qué fichero está su contraseña; en una de prueba, con qué usuario y contraseña de ejemplo se entra. La contraseña de producción no se debe (MUST NOT) escribir en la pantalla.

#### Scenario: Una de producción, recién instalada

- **WHEN** termina de instalarse una de producción
- **THEN** dice la dirección en la que se añaden las cuentas, y que la contraseña está en `.env`
- **AND** la contraseña no sale

#### Scenario: Una de prueba, recién instalada

- **WHEN** termina de instalarse una de prueba
- **THEN** dice con qué usuario y contraseña se gestionan los formularios de ejemplo

### Requirement: Los idiomas de las páginas

Quien instala debe (MUST) poder elegir en qué idiomas están la página de inicio y «Mis envíos», entre los que hay, y en qué orden. El primero debe (MUST) ser el de quien no lee ninguno. Si no se dice, deben (MUST) estar todos.

#### Scenario: Primero, el gallego

- **GIVEN** una instalación con `LANGUAGES=gl,es`
- **WHEN** alguien con el navegador en alemán abre la página de inicio
- **THEN** la lee en gallego, y puede cambiar al castellano

#### Scenario: Un idioma que no hay

- **WHEN** alguien pone `LANGUAGES=es,fr`
- **THEN** no se cambia nada, y se dice cuáles se pueden poner
