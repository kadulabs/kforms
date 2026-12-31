# Diseño

## Context

De quien entra se guardan el nombre y el correo. Los grupos llegan de Keycloak en cada entrada, sólo se miran para saber si puede crear formularios, y no se
guardan.

## Decisions

- **Los grupos de cada persona se guardan en `users`,** y se sustituyen cada vez que entra. No hay otra manera de saberlos: Kadu Forms no pregunta nada a Keycloak
  fuera de una entrada.
- **Si un formulario está limitado es una columna más de `forms`,** y sólo tiene efecto si pide la cuenta. Quien cambia de opción no pierde la lista.
- **La lista es una tabla, `form_allowlist`:** cada fila es un correo, en minúsculas, o el nombre de un grupo. Se compara al abrir el formulario y otra vez al
  enviarlo, dentro de la misma consulta que guarda la respuesta. Así, quitar a alguien vale al momento.
- **Un correo sólo vale si Keycloak lo da por comprobado,** como al compartir las respuestas: si no, bastaría con escribir el de otra persona en la propia cuenta.
- **Al añadir correos se leen de lo que se pegue:** separados por comas, puntos y comas, espacios o líneas, y también como los copia un programa de correo,
  `Ana García <ana@example.org>`. Si alguno no es un correo, no se añade ninguno y se dice cuáles son.
- **Se proponen los grupos de quienes ya han entrado,** y se puede escribir otro. Si nadie de un grupo ha entrado, la lista lo dice, porque puede estar mal escrito.
- **La página de inicio pregunta quién ha entrado.** A quien no, no le dice que haya formularios para otras personas.

## Risks / Trade-offs

- [Un cambio de grupo no se nota hasta que la persona vuelve a entrar, como mucho doce horas después] → se dice en la documentación.
- [Quien crea formularios ve los nombres de todos los grupos conocidos] → son los de la universidad, y no dicen quién está en ellos.
- [Una lista de miles de correos] → se admiten hasta 2000 en cada vez y se enseñan los diez primeros, con un buscador.
