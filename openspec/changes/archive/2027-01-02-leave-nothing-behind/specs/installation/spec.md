# Cambios

## MODIFIED Requirements

### Requirement: Producción con HTTPS

Una instalación de producción debe (MUST) tener una dirección que empiece por `https://`, y decir al navegador que vuelva siempre así. Debe (MUST) conseguir su certificado sola o, si se le dice que hay otro proxy delante, escuchar sin él. Entonces sólo debe (MUST) creer a ese proxy cuando dice quién hace cada petición.

#### Scenario: Una dirección sin HTTPS

- **WHEN** se instala una de producción con una dirección que empieza por `http://`
- **THEN** se rechaza, y no se instala nada

#### Scenario: Detrás de otro proxy

- **WHEN** se instala con `HTTPS=external`
- **THEN** responde sin certificado en un puerto de la propia máquina
- **AND** no usa los puertos 80 y 443

#### Scenario: El proxy está en otra máquina

- **WHEN** se elige escuchar en una dirección a la que llegan otras máquinas, sin decir la del proxy
- **THEN** se rechaza, y el mensaje nombra la opción que falta

#### Scenario: Alguien se hace pasar por el proxy

- **GIVEN** una instalación detrás de un proxy que está en otra máquina
- **WHEN** una tercera máquina envía una petición que dice venir de otra red
- **THEN** cuenta como suya, y no como de esa red
