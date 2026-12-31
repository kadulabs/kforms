# Propuesta

## Why

Las respuestas de un formulario sólo las ve quien lo creó. En una universidad las suelen atender varias personas, y si no se comparten aquí se acaban enviando
por correo en una hoja de cálculo.

## What Changes

- Quien creó un formulario ve quién puede ver sus respuestas, añade a alguien por su correo y lo quita (RF-ADM-06).
- Se puede añadir a quien todavía no ha entrado nunca: podrá verlas cuando entre con ese correo.
- Con quien se comparte ve las respuestas y las descarga. No cambia el formulario ni añade a nadie.

Está terminado cuando, en una instalación de prueba, una persona comparte un formulario con otra, que entra, ve las respuestas y deja de verlas cuando la
quitan.

**Queda fuera:**

- Avisar por correo a quien se añade. La página lo dice, para que se lo diga quien lo comparte.
- Compartir con un grupo, y dejar que otra persona cambie el formulario. No están en la primera etapa.

**Descartado:**

- *Buscar a las personas por su nombre.* Habría que enseñar a cualquiera la lista de quienes tienen cuenta, y Kadu Forms sólo conoce a quien ya ha entrado.

## Capabilities

### New Capabilities

- `sharing`: con quién se comparten las respuestas de un formulario, y qué puede hacer esa persona.
