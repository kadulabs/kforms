# Diseño

## Context

La página de un formulario sólo admite lo que viene de su propio servidor, y no le dice a ninguna otra web de dónde viene quien pulsa un enlace. Los reproductores de vídeo van en contra de las dos cosas.

## Decisions

- **La dirección se guarda tal como se ha escrito,** y se convierte en la del reproductor al enseñarla. Si una de esas webs cambia su reproductor, basta con una versión nueva de Kadu Forms.
- **Sólo se admiten marcos de `www.youtube-nocookie.com` y `player.vimeo.com`,** que tienen una manera de no seguir a quien los ve. Cualquier otra dirección se abre en otra pestaña, sin que pueda tocar
  la página de donde viene.
- **Al reproductor se le dice en qué web está, y no en qué página.** Sin ese dato YouTube no enseña nada, y así no sabe qué formulario es.
- **El marco va con `sandbox`:** puede reproducir y abrir otra pestaña, y no puede cambiar la página.
- **Antes de pulsar sólo hay un botón pequeño, con el título y la web.** No hay portada que enseñar, y un hueco del tamaño del vídeo sería la mitad de la pantalla de un móvil.
- **Si un fichero no se puede ver, el botón pasa a ser un enlace** a su dirección, y se dice.
- **Al pulsar se calla «Escuchar»,** para que no hablen los dos.

## Risks / Trade-offs

- **Un vídeo puede desaparecer o cambiar** sin que nadie avise a quien creó el formulario. Pasa con cualquier enlace.
- **Si quien lo subió no deja verlo en otras webs,** el aviso lo da el reproductor, y desde fuera no se puede saber. La guía dice que se compruebe en la vista previa.
- **Lo que se dice en él es optativo.** Hacerlo obligatorio impediría poner un vídeo que no tiene palabras.
