# Diseño

- **El formato va aparte del texto.** Cada texto sigue siendo una cadena sin signos, y `format` dice desde qué carácter hasta cuál se ve de otra manera. Quien no conoce `format` no tiene que limpiar nada. Se cuenta
  en [la decisión D33](../../../../docs/development/decisions.md).
- **Las listas sí están en el texto,** como líneas que empiezan por un guion o por un número con su punto. Así también se entienden en un correo o en una hoja de cálculo.
- **El campo es de Lexical** ([D34](../../../../docs/development/decisions.md)), que trabaja con su propio árbol. `edit/rich-nodes.ts` lo convierte en texto y marcas, y al revés. Es el único sitio que conoce los dos.
- **Lo que no se puede guardar se quita al momento,** y no al guardar: lo que se pega de otro programa se ve en el campo como se verá en el formulario.
- **Hay un campo de estos por cada opción.** La página se le da a cada uno al final, cuando ya tiene su texto; al revés, cada cambio mide la página entera, y abrir una pregunta de 200 opciones tarda cinco segundos.
