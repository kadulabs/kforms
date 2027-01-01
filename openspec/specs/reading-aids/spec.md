# reading-aids Specification

## Purpose

Lo que puede cambiar quien responde un formulario para leerlo mejor: el tamaño del texto, la separación, el fondo, seguirlo línea a línea y escucharlo.

## Requirements

### Requirement: Elegir cómo se ve el texto

En las páginas de un formulario, quien responde debe (MUST) poder agrandar el texto, separar más las letras, las palabras y las líneas, y cambiar el fondo por uno crema o uno
oscuro. Con cualquier combinación, las páginas deben (MUST) cumplir el nivel AA de las WCAG 2.2 en lo que pueda encontrar una comprobación automática, sin desplazamiento horizontal
en una ventana de 320 píxeles, sea cual sea el color de la universidad.

#### Scenario: Letra muy grande en un móvil

- **WHEN** alguien elige el texto muy grande y separado en una ventana de 320 píxeles
- **THEN** lee y responde todas las preguntas sin desplazarse de lado

#### Scenario: Fondo oscuro con un color de universidad oscuro

- **GIVEN** una instalación con un azul muy oscuro
- **WHEN** alguien elige el fondo oscuro
- **THEN** los botones, los enlaces y lo que está marcado se distinguen del fondo

#### Scenario: Lo imprime

- **GIVEN** alguien con el fondo oscuro
- **WHEN** imprime lo que ha enviado
- **THEN** sale en negro sobre blanco

### Requirement: Lo elegido se recuerda en el navegador

Lo que elige alguien debe (MUST) valer para todos los formularios que abra después en ese navegador, y debe (MUST) poder dejarlo como estaba de una vez. No debe (MUST NOT) enviarse al
servidor.

#### Scenario: Abre otro formulario

- **GIVEN** alguien que ha elegido el fondo crema
- **WHEN** abre otro formulario otro día
- **THEN** lo ve con el fondo crema

#### Scenario: Se arrepiente

- **GIVEN** alguien que ha elegido varias ayudas
- **WHEN** pulsa que quede como estaba
- **THEN** no queda ninguna, y lo que había respondido sigue ahí

### Requirement: Seguir la lectura línea a línea

Quien responde debe (MUST) poder poner una banda que deje a la vista unas líneas y atenúe el resto. Debe (MUST) seguir al puntero, al dedo y al teclado, y no debe (MUST NOT) impedir que se
pulse nada.

#### Scenario: Con el teclado

- **GIVEN** alguien que lee línea a línea
- **WHEN** pasa a la pregunta siguiente con el tabulador
- **THEN** la banda va a esa pregunta

#### Scenario: Pulsa algo atenuado

- **WHEN** pulsa una opción que está fuera de la banda
- **THEN** la opción queda marcada, y la banda va ahí

### Requirement: Escuchar las preguntas

Quien responde debe (MUST) poder escuchar cada bloque de preguntas, ver qué pregunta se está leyendo y pararlo cuando quiera. Sólo se deben (MUST) usar voces que estén en su aparato: el texto
no debe (MUST NOT) salir de él.

#### Scenario: Escucha un bloque

- **WHEN** alguien pulsa que se lea un bloque
- **THEN** oye su título y sus preguntas, con su ayuda y sus opciones, por orden, y la pregunta que suena está señalada

#### Scenario: Cambia de página

- **GIVEN** un bloque que se está leyendo
- **WHEN** pasa a la página siguiente
- **THEN** la voz se calla

#### Scenario: Sólo hay voces de internet

- **GIVEN** un navegador cuyas voces mandan el texto fuera
- **WHEN** alguien abre las ayudas de lectura
- **THEN** no se le ofrece escuchar

### Requirement: Lo que elige quien lee va antes que el aspecto

Con el fondo crema o el oscuro, el fondo del tema y la imagen de fondo no se deben (MUST NOT) ver. El tamaño y la separación que ha elegido quien lee deben (MUST) aplicarse con cualquier tema.

#### Scenario: Fondo oscuro en un formulario con tema

- **GIVEN** un formulario con el tema «Sol» y una imagen de fondo
- **WHEN** quien responde elige el fondo oscuro
- **THEN** lo ve oscuro, sin la imagen
- **AND** los botones y lo que está marcado conservan el color del tema, con contraste suficiente

### Requirement: Escuchar en el idioma en que se lee

Sólo se debe (MUST) ofrecer escuchar si el aparato tiene una voz en el idioma en que se está leyendo el formulario.

#### Scenario: Cambia al inglés

- **GIVEN** alguien que lee en inglés en un aparato que sólo tiene voces en castellano
- **WHEN** abre las ayudas de lectura
- **THEN** no se le ofrece escuchar

### Requirement: Escuchar un aviso

Al escuchar un bloque que es un aviso se debe (MUST) decir primero que lo es, en el idioma del formulario.

#### Scenario: Con voz

- **WHEN** alguien pulsa «Escuchar» en un aviso que no deja enviar
- **THEN** oye «Así no se puede enviar», y después su título y su texto

### Requirement: Oír lo que se calcula

Al leer en voz alta una pregunta que se calcula se debe (MUST) decir el resultado o, si todavía no lo hay, que sale de lo que se responda. Quien usa un lector de pantalla debe (MUST) oír el resultado cuando cambia.

#### Scenario: Escuchar el importe

- **GIVEN** un importe que ya se ha calculado
- **WHEN** alguien pide oír ese bloque
- **THEN** oye el nombre de la pregunta y el importe
