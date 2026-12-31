# Propuesta

## Why

Quien abre un formulario tiene que reconocer de quién es antes de escribir sus datos. Hoy sólo ve el nombre de la universidad, con el color de Kadu Forms.

## What Changes

- La instalación tiene un color, que se dice con una opción. De él salen los botones, los enlaces y lo que está elegido (RF-ADM-01).
- La instalación tiene un logotipo, que se pone y se quita con un comando.
- Los dos se ven en las páginas de quien responde, de quien gestiona y en la de entrar, y el logotipo también en el resguardo impreso.
- Con cualquier color, los textos se leen con el contraste que pide WCAG 2.2 AA.

Está terminado cuando quien instala da su color y su logotipo, y los ven todas las personas que usan Kadu Forms.

**Queda fuera:**

- Un aspecto distinto en cada formulario, con su portada. No está en la primera etapa.
- Cambiarlos desde una página de administración.
- La tipografía, las esquinas y los demás colores.

**Descartado:**

- *Que cada universidad escriba su propia hoja de estilos.* Se rompería en cada versión, y nadie comprobaría si se puede leer.
- *Pedir varios colores.* Con uno se calculan los demás, y no hay que elegir parejas que contrasten.
- *Dejar el fichero del logotipo junto al guion.* Habría que copiarlo aparte, y un fichero cambiado no se ve hasta crear otra vez el contenedor.
- *Aceptar cualquier formato de imagen.* SVG y PNG se ven bien en todos los tamaños y admiten un fondo transparente.

## Capabilities

### New Capabilities

- `brand`: el color y el logotipo de la universidad, dónde se ven y cómo se siguen leyendo los textos.

### Modified Capabilities

- `installation`: la opción del color y el comando del logotipo.
