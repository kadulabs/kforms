# Tareas

## 1. Opciones

- [x] 1.1 Comando que completa y comprueba `.env`; pruebas de cada opción, de lo que se conserva y de lo que se rechaza

## 2. Imagen y servicios

- [x] 2.1 Imagen que funciona sin ser root; responde en `/healthz`
- [x] 2.2 Fichero de Compose con el servidor y la entrada; la prueba lo lee y falla si un servicio está abierto

## 3. Guion

- [x] 3.1 `install`, `start`, `stop`, `status`, `logs` y `uninstall`; la prueba hace todo el recorrido en un directorio vacío
- [x] 3.2 Las pruebas del navegador pasan contra el sistema instalado

## 4. Alrededor

- [x] 4.1 Trabajo de la integración continua que hace 2.2, 3.1 y 3.2; pasan `actionlint` y `shellcheck`
- [x] 4.2 Guía para instalarlo, con la memoria y el disco medidos; alguien la puede seguir palabra por palabra
