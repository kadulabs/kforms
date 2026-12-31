# Kadu Forms

Formularios y trámites para universidades. Cualquier unidad crea un formulario sin programar, comparte su dirección y ve las
respuestas en un solo sitio. Es software libre, y cada universidad lo instala en sus propios servidores.

![Un formulario para pedir material audiovisual, como lo ve quien lo rellena](docs/images/fill.png)

- **Crea un formulario** en un editor visual, desde cero, con una plantilla o con un documento de Word o un PDF que ya tengas. Lo pueden editar varias
  personas a la vez, y si lo cambias, las respuestas que ya tienes se conservan.
- **Compártelo** con una dirección corta, un código QR o invitaciones por correo, dentro de otra web, en papel o proyectado en una clase.
- **Se responde** en el ordenador o en el móvil, en el idioma de cada persona y en el plazo que digas. Sin tener cuenta o, si lo decides, sólo quien entre con la suya, con su nombre o de
  forma anónima, y una vez por persona.
- **Las respuestas**, en una tabla y en gráficos. Descárgalas en una hoja de cálculo, recibe un aviso cuando lleguen y publica los resultados sin señalar a nadie.
- **Haz cuestionarios** con puntos: se corrigen solos, y lo que no, lo corrige una persona. La nota se publica cuando tú digas.
- **Es de la universidad**: con su nombre, su logotipo y su color, en sus servidores y con sus cuentas.

![El editor de formularios, con una pregunta elegida y sus propiedades a la derecha](docs/images/editor.png)

> [!NOTE]
> El proyecto está empezando. Funciona, pero todavía no hay una versión publicada: de momento se instala desde el código. Un formulario
> se puede responder en castellano, catalán, euskera, gallego e inglés; crearlo y gestionarlo, sólo en castellano.

## Probarlo

Con Linux, Git y [Docker](https://docs.docker.com/engine/install/):

```bash
git clone https://github.com/kadulabs/kforms.git kaduforms
kaduforms/scripts/images.sh                          # construye las imágenes: unos minutos, la primera vez
mkdir forms && cp kaduforms/kaduforms forms/ && cd forms
./kaduforms install DEPLOYMENT=trial
```

Al terminar, abre <http://localhost:8080>. Hay formularios de ejemplo y una persona que los gestiona: usuario `ines`, contraseña `ines`.
Para quitarlo todo, `./kaduforms uninstall --data`.

## Documentación

| | |
|---|---|
| [Tu primer formulario](docs/guide/first-form.md) | En diez minutos, de principio a fin |
| [Usar Kadu Forms](docs/guide/README.md) | Todo lo que se puede hacer con un formulario y con sus respuestas |
| [Instalarlo](docs/install.md) | Ponerlo en producción, el correo, las copias de seguridad y las versiones nuevas |
| [Las cuentas](docs/accounts.md) | Añadir personas, conectar la cuenta de la universidad y decidir quién crea formularios |

## Cómo se hace

| | |
|---|---|
| [Requisitos](docs/development/requirements.md) | Qué tiene que hacer |
| [Arquitectura](docs/development/architecture.md) | Las piezas del sistema, los datos y las reglas del código |
| [Decisiones](docs/development/decisions.md) | Qué se ha elegido, por qué y qué se ha descartado |
| [Proceso](docs/development/process.md) | Quién hace qué. La mayor parte del código la escribe un agente, y decide una persona |
| [Cómo colaborar](CONTRIBUTING.md) | De la incidencia a la integración |

## Licencia

[Apache 2.0](LICENSE)
