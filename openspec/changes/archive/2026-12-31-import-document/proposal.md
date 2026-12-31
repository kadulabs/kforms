# Propuesta

## Why

Casi todas las encuestas y solicitudes de una universidad ya están escritas, en Word o en PDF. Pasarlas a mano es copiar y pegar pregunta por pregunta, y es el trabajo que más desanima a dejar de repartirlas en papel.

## What Changes

- **«Desde un documento»** en «Crear formulario» (RF-DIS-05): un Word (`.docx`) o un PDF, que se elige o se suelta en la página. Se lee en el navegador y no se envía a ningún sitio.
- **Una lista con lo que se ha entendido**: títulos, preguntas, opciones, tablas y escalas, cada pregunta con su tipo, que se puede cambiar. Lo que no está claro se resalta y dice por qué.
- **El formulario se crea después de revisarla**, y se sigue en el editor.
- Se añade `pdfjs-dist`, que sólo se descarga al elegir un PDF ([D48](../../../../docs/development/decisions.md)).

Está terminado cuando un cuestionario de dos páginas de Word es un formulario en menos de cinco minutos, contando con revisarlo.

**Queda fuera:** los documentos escaneados, los de Word antiguos (`.doc`), los de LibreOffice (`.odt`), copiar las imágenes, y poner solas las condiciones que el papel dice con palabras.

**Descartado:**

- *Crear el formulario directamente.* En el editor no se ve qué era dudoso, y habría que mirarlo todo.
- *Leerlo en el servidor.* Un impreso puede tener datos de personas, y abrir ficheros de cualquiera es un riesgo que no hace falta.
- *No dejar crearlo hasta haber mirado lo dudoso.* Casi siempre está bien, y en un cuestionario de sesenta preguntas serían veinte clics.
