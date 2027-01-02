# Propuesta

## Why

Una convocatoria de ayudas se resuelve con un baremo: cada mérito vale unos puntos, con un máximo por cada clase. Hoy se hace en una hoja de cálculo aparte, que cada persona rellena a su manera y la comisión vuelve a sumar. Con tablas y cálculos ya se puede hacer en el formulario, pero montarlo desde cero cuesta.

Al montarlo ha salido un fallo: `MIN(SUMA([Puntos]); 40)`, que es como se pone un máximo, daba los 40 puntos a quien no había puesto ningún mérito.

## What Changes

- Una plantilla más, «Convocatoria de ayudas», con requisitos que no dejan seguir a quien no los cumple, méritos de tres clases que se puntúan solos, y lo que comprueba y decide la comisión.
- `MIN` y `MAX` no dan nada mientras lo único que hay son los números escritos en la fórmula.
- Una guía de cómo hacer una convocatoria, desde las bases hasta la lista con los puntos.

Está terminado cuando alguien crea una convocatoria con la plantilla, pone las cantidades de sus bases, y los puntos salen bien también para quien no tiene ningún mérito.

## Queda fuera

- Saber si alguien cumple los requisitos sin preguntárselo.
- Publicar las listas desde Kadu Forms.

## Descartado

- **Un tipo de pregunta para los baremos.** Cada convocatoria puntúa de una manera: unas por años, otras por horas, otras con un coeficiente. Con una tabla y una fórmula valen todas, y quien ya sabe hacer una suma no tiene que aprender nada más.
- **Que lo que está en blanco cuente como cero en `MIN`.** El menor de varios gastos sería cero en cuanto alguien dejara uno sin rellenar.
