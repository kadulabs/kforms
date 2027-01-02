# Las cuentas

Responder un formulario no necesita cuenta, salvo que [quien lo creó la pida](guide/settings.md#quién-puede-responder). Quien los crea, o ve sus
respuestas, tiene que entrar siempre.

De las cuentas se encarga [Keycloak](https://www.keycloak.org), que viene en la instalación. Sabe quién es cada persona, y guarda las
contraseñas de las que no usan la cuenta de la universidad. Kadu Forms nunca las ve.

## Administrar las cuentas

Las cuentas se administran en la dirección de la instalación, seguida de `/auth/admin`, como
`https://forms.example.org/auth/admin`:

- El usuario es `admin`.
- La contraseña se generó al instalar. Está en el fichero `.env`, en `KEYCLOAK_ADMIN_PASSWORD`.

Arriba a la izquierda, en **Administrar realms**, elige **kaduforms**. Ahí están las cuentas de Kadu Forms. El otro, **master**, es sólo para
quien administra Keycloak.

> [!TIP]
> Keycloak avisa de que ese usuario es temporal. En **master**, crea otro con tu nombre y [su contraseña](#añadir-una-persona). En **Mapeo de roles → Asignar rol → Roles de realm**, marca `admin` y pulsa **Asignar**.
> Ponle una contraseña larga: con ella se puede entrar como cualquiera. Después, entra con él y borra el primero. El guion no lo necesita.

## Añadir una persona

En **Usuarios**, pulsa **Crear nuevo usuario**, o **Agregar usuario** si ya hay alguien:

1. Escribe el nombre de usuario, el correo, el nombre y el apellido.
2. Marca **Correo electrónico verificado**, si sabes que esa dirección es suya. Sin eso, nadie puede
   [compartir un formulario](guide/people.md) con esa persona, ni se la avisa por correo, ni puede [revisar las denuncias](install.md#quién-revisa-las-denuncias).
3. Si puede crear formularios y sólo lo puede hacer un grupo, pulsa **Unirse a Grupos** y elígelo.
4. Después de crearla, en **Credenciales → Establecer contraseña**, escribe una. Si queda marcada como temporal, tendrá que cambiarla
   al entrar.

Si la instalación [puede enviar correos](install.md#el-correo), no hace falta que sepas su contraseña. Sáltate el último paso y dile que pulse
**¿Has olvidado la contraseña?** en la página de entrar: le llegará un enlace, que vale media hora, para poner la suya. También sirve para quien
la haya olvidado.

### Cómo tiene que ser una contraseña

Con doce letras, números o signos como mínimo, y que no sea el usuario ni el correo. Vale una frase. Se cambia en **Autenticación → Políticas → Política de contraseña**, y Kadu Forms no lo vuelve a tocar. A quien entra con la
cuenta de la universidad no le afecta: la suya la decide la universidad.

Después de muchos intentos equivocados seguidos, Keycloak deja de admitir esa cuenta durante un rato, que va creciendo. Se cambia en **Configuraciones del realm → Defensas de seguridad**.

## Quién puede crear formularios

La opción `FORM_CREATORS_GROUP` del fichero `.env` dice qué grupo puede crear formularios. Si está vacía, puede cualquiera que
entre, y con la cuenta de la universidad eso incluye al alumnado.

```bash
./kaduforms start FORM_CREATORS_GROUP=form-creators
```

El grupo `form-creators` ya existe, sin nadie. Los cambios de grupo se notan la próxima vez que la persona entra.

## Los grupos

Un formulario se puede limitar a [unos grupos](guide/settings.md#sólo-algunas-personas-y-grupos). También se puede [compartir con uno](guide/people.md#añadir-un-grupo), para que todas las personas que están en él lo editen o vean sus respuestas. Son los grupos de Keycloak, en **Grupos**, y se
reconocen por su nombre: que no haya dos iguales. Ponles nombres que entienda quien hace formularios, como «Profesorado de Química», porque los verá al elegir.

Para que una persona esté en el suyo sin hacerlo a mano, haz que lo ponga la cuenta de la universidad, como se explica [más abajo](#con-openid-connect).
Kadu Forms mira los grupos de cada persona cuando entra, y la sesión dura doce horas como mucho.

Quien crea un formulario también lo puede [abrir a toda la universidad](guide/people.md#toda-la-universidad). Para Kadu Forms eso es **cualquiera que pueda entrar con una cuenta**: si en Keycloak pones cuentas de personas de fuera, o dejas que cada una
se cree la suya, también verán esas respuestas.

Un formulario [puede ser de un grupo](guide/people.md#cuando-es-de-un-grupo), y entonces cualquiera que esté en él lo puede eliminar. A quien le pasan un formulario le basta con tener cuenta: no hace falta que pueda crearlos.

## Conectar la cuenta de la universidad

Quien entra ve un botón con la cuenta de la universidad, y debajo, el usuario y la contraseña. Se conecta en **Proveedores de
identidad**, con OpenID Connect o con SAML. Si la universidad sólo tiene un directorio LDAP o Active Directory, se conecta en
**Federación de usuarios**: entonces no hay botón, y cada persona escribe su usuario y su contraseña de siempre. También ahí hay que activar
**Confianza en el correo electrónico**.

### Con OpenID Connect

1. Pide a quien lleva las cuentas de la universidad que dé de alta una aplicación. Necesita la dirección de vuelta, que acaba con el
   alias que elijas en el paso 2:

   ```text
   https://forms.example.org/auth/realms/kaduforms/broker/university/endpoint
   ```

   Te dará un identificador, un secreto y la dirección de su configuración, que termina en `/.well-known/openid-configuration`.
2. En **Proveedores de identidad**, elige **OpenID Connect v1.0** y escribe el alias, `university`; el nombre para mostrar, `la cuenta de la
   universidad`, que en el botón se lee «Entrar con la cuenta de la universidad»; y lo que te han dado. Pulsa **Agregar**.
3. Más abajo salen entonces sus **Configuraciones avanzadas**. Activa **Confianza en el correo electrónico**, para que se puedan compartir respuestas con esas
   personas, y en **Modo de sincronización** elige **Forzar** y pulsa **Guardar**. Así, el nombre y los grupos se actualizan cada vez que alguien entra.

Para que los grupos de la universidad valgan aquí, añade en la pestaña **Mapeadores** uno de tipo **Advanced Claim to Group** por cada grupo: di
qué dato y qué valor manda la universidad, y elige el grupo de Keycloak. Con el grupo `form-creators` dices quién puede crear formularios.

### Con SAML

Es igual, con **SAML v2.0** en el paso 2. En lugar de un identificador y un secreto, se intercambian los metadatos. Los detalles están en
la [documentación de Keycloak](https://www.keycloak.org/docs/latest/server_admin/#_identity_broker).

> [!NOTE]
> La conexión con OpenID Connect se ha probado con otro Keycloak que hace de universidad. Con SAML y con LDAP todavía no se ha probado.

## Si alguien se va

Desactiva o borra su cuenta en Keycloak, y no podrá volver a entrar. Hazlo también si entraba con la cuenta de la universidad: con el enlace para
recuperar la contraseña puede haberse puesto una aquí. Si en ese momento estaba dentro, puede seguir hasta doce horas. Para
echar a todo el mundo, y que cada persona tenga que entrar otra vez:

```bash
docker compose exec database psql --username=kaduforms --command='delete from sessions'
```

## Cerrar la administración a Internet

La página de administración está en la dirección pública, protegida por la contraseña de quien administra. La que se genera al instalar tiene 32 letras. Si la universidad tiene su propio
proxy, deja pasar `/auth/admin` y `/auth/realms/master` sólo desde la red de quien administra.
