# Kadu Forms

Formularios y trámites para universidades. Cualquier unidad crea un formulario sin programar, comparte su dirección y ve las
respuestas en un solo sitio. Es software libre, y cada universidad lo instala en sus propios servidores.

![Un formulario para pedir material audiovisual, como lo ve quien lo rellena](docs/images/fill.png)

- **Crea un formulario** en un editor visual, con vista previa, y compruébalo antes de publicarlo. Si lo cambias, las respuestas que ya
  tienes se conservan.
- **Se responde** en el ordenador o en el móvil, sin tener cuenta y en el plazo que digas. Si lo decides, sólo quien entre con la suya, con su nombre o de
  forma anónima, y una vez por persona.
- **Las respuestas**, en una tabla: búscalas, léelas, descárgalas en Excel, CSV o JSON, compártelas y recibe un aviso cuando lleguen.
- **Se entra** con la cuenta de la universidad, o con usuario y contraseña.
- **Es de la universidad**: con su nombre, su logotipo y su color, y en sus servidores.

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
| [Usar Kadu Forms](docs/guide/README.md) | Crear un formulario, publicarlo y ocuparse de las respuestas |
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
