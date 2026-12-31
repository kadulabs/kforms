# Diseño

## Context

Quién puede ver cada formulario ya está en `form_members`, y se comprueba en cada petición. Falta escribir en esa tabla, y qué pasa con quien todavía no ha
entrado: Kadu Forms no sabe que existe.

## Decisions

- **Se comparte con un correo.** Si ya ha entrado alguien con esa dirección, puede verlas desde ese momento. Si no, la dirección queda apuntada en
  `form_invitations`, y se convierte en permiso cuando esa persona entra.
- **Sólo vale un correo que el servicio de cuentas haya comprobado.** Si no, bastaría con escribir la dirección de otra persona en la propia cuenta para ver lo
  que se comparte con ella.
- **El permiso es de la persona, y no de la dirección.** Si después cambia de correo no pierde nada, y si la universidad da su dirección a otra persona, esa no
  gana nada.
- **Quitar a alguien vale desde la siguiente petición**, porque el permiso no se guarda en la sesión.
- **Deshacer es volver a añadir.** No hace falta guardar nada más.

## Risks / Trade-offs

- [Quien crea formularios puede saber si una dirección tiene cuenta, y cómo se llama] → es gente de la misma universidad, y sólo lo ve al compartir con ella
  las respuestas.
- [Una universidad que no marca los correos como comprobados no puede compartir] → la guía de las cuentas dice qué hay que activar.
