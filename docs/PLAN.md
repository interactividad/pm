# Plan de implementación del proyecto MVP

## Convenciones del plan

- Las casillas deben marcarse únicamente cuando el paso correspondiente esté implementado y validado.
- Las credenciales válidas del MVP son `user` / `password`, según AGENTS.md.
- La ejecución será local mediante Docker.
- No se añadirán funciones fuera del MVP.
- Ninguna fase posterior comienza hasta completar sus prerequisitos.

## Parte 1: Planificación

- [x] Revisar los requisitos y confirmar las decisiones técnicas.
- [x] Inventariar la aplicación Next.js existente y documentarla en `frontend/AGENTS.md`.
- [x] Enriquecer este plan con tareas, pruebas y criterios de éxito.
- [x] Presentar el plan al usuario y obtener aprobación antes de continuar.

### Pruebas y criterios de éxito

- [x] Este documento contiene una lista comprobable para cada fase.
- [x] Existe `frontend/AGENTS.md` con la estructura, estado y comandos del frontend.
- [x] El usuario ha aprobado explícitamente el plan.

## Parte 2: Estructura

- [x] Crear `Dockerfile` para construir o ejecutar el backend y el frontend.
- [x] Configurar FastAPI en `backend/` y usar `uv` para las dependencias Python.
- [x] Servir desde FastAPI una página estática de demostración en `/`.
- [x] Crear una ruta de API con respuesta verificable.
- [x] Crear scripts de inicio y parada para Windows, macOS y Linux en `scripts/`.
- [x] Definir variables locales necesarias, incluyendo `OPENROUTER_API_KEY`, sin registrar secretos.

### Pruebas

- [x] Ejecutar el contenedor desde una construcción limpia.
- [x] Comprobar `GET /` y confirmar que devuelve HTML válido.
- [x] Comprobar la ruta de API desde el navegador o mediante una llamada HTTP.
- [x] Comprobar inicio y parada en al menos el entorno disponible.
- [x] Ejecutar una construcción Docker limpia sin errores.

### Criterios de éxito

- [x] `/` sirve una página HTML local.
- [x] `/api/health` o una ruta equivalente devuelve éxito.
- [x] Los scripts documentados realizan arranque y parada previsibles.

## Parte 3: Integración del frontend

- [x] Configurar Next.js para exportación estática compatible con FastAPI.
- [x] Ajustar `next.config.ts` y generar los archivos estáticos en la ruta esperada.
- [x] Copiar o servir el export estático desde FastAPI.
- [x] Mostrar el tablero Kanban de demostración en `/`.
- [x] Mantener columnas, tarjetas, renombrado, arrastre, edición, creación y eliminación existentes.
- [x] Añadir edición del título y los detalles de una tarjeta si aún no existe.

### Pruebas

- [x] Ejecutar pruebas Vitest existentes y nuevas.
- [x] Ejecutar Playwright para carga, columnas, creación, edición y movimiento.
- [x] Ejecutar el build Next.js y verificar que la exportación estática se genera.
- [x] Ejecutar la aplicación completa con Docker y comprobar `/`.

### Criterios de éxito

- [x] La aplicación completa se muestra correctamente desde FastAPI en `/`.
- [x] Las cinco columnas de demostración son visibles.
- [x] Las acciones locales del tablero funcionan sin consola ni build con errores.

## Parte 4: Inicio de sesión simulado

- [x] Crear una pantalla de inicio de sesión accesible como primera vista.
- [x] Validar exactamente `user` / `password` en el frontend o mediante una API local simple.
- [x] Mantener la sesión únicamente para la sesión del navegador usando almacenamiento local o similar.
- [x] Mostrar el tablero únicamente después de iniciar sesión.
- [x] Añadir cierre de sesión que finalice la sesión y vuelva a la pantalla de acceso.
- [x] No exponer credenciales adicionales ni crear registro de usuarios en el MVP.

### Pruebas

- [x] Credenciales correctas permiten entrar.
- [x] Credenciales incorrectas muestran error y conservan el formulario.
- [x] Recargar con sesión activa conserva el acceso.
- [x] Cerrar sesión requiere iniciar sesión de nuevo.
- [x] Playwright cubre entrada, acceso denegado y cierre de sesión.

### Criterios de éxito

- [x] Un usuario sin sesión no puede ver el tablero en `/`.
- [x] `user` / `password` funciona de forma consistente.
- [x] El cierre de sesión devuelve a la pantalla de inicio.

## Parte 5: Modelado de la base de datos

- [x] Proponer tablas para usuarios, tableros, columnas y tarjetas.
- [x] Preparar el esquema JSON del tablero en `docs/`.
- [x] Documentar identificadores, relaciones, orden de tarjetas y nombres por defecto.
- [x] Diseñar el modelo para admitir varios usuarios aunque el MVP use uno.
- [x] Mantener un único tablero por usuario en las reglas del MVP.
- [x] Documentar inicialización, migraciones mínimas y comportamiento si SQLite no existe.
- [ ] Obtener aprobación del usuario antes de implementar el backend de persistencia.
- [x] Obtener aprobación del usuario antes de implementar el backend de persistencia.

### Contenido mínimo del documento de diseño

- [x] Diagrama o descripción de entidades y relaciones.
- [x] Ejemplo JSON completo del tablero.
- [x] Convenciones de nombres e identificadores.
- [x] Estrategia de persistencia del orden de columnas y tarjetas.
- [x] Riesgos conocidos y decisiones tomadas.

### Pruebas y criterios de éxito

- [ ] El esquema refleja todas las operaciones del tablero.
- [ ] El ejemplo JSON puede convertirse a/desde las entidades sin pérdida.
- [ ] El documento está aprobado antes de modificar la base de datos.

## Parte 6: Backend

- [x] Crear SQLite si el archivo no existe y inicializar tablas al arrancar.
- [x] Añadir dependencias y configuración mínima de FastAPI.
- [x] Implementar lectura del tablero del usuario.
- [x] Implementar actualización de títulos de columnas.
- [x] Implementar creación, edición, eliminación y movimiento de tarjetas.
- [x] Implementar actualización completa o parcial del tablero según la API diseñada.
- [x] Mantener el MVP limitado al usuario `user`.
- [x] Preparar el código para identificar al usuario por ID sin habilitar autenticación completa.

### Pruebas

- [x] Prueba de creación automática de SQLite.
- [x] Pruebas unitarias para CRUD de columnas y tarjetas.
- [x] Pruebas unitarias para movimientos dentro y entre columnas.
- [x] Pruebas de API para leer y modificar el tablero.
- [x] Prueba de persistencia reiniciando el backend.
- [x] Pruebas de datos de entrada inválidos y recursos inexistentes.

### Criterios de éxito

- [x] Una base nueva funciona sin configuración manual.
- [x] Todas las operaciones modifican SQLite y sobreviven a reinicios.
- [x] Las rutas devuelven respuestas JSON y códigos HTTP coherentes.

## Parte 7: Frontend + Backend

- [x] Sustituir el estado únicamente local por carga desde la API.
- [x] Guardar cambios de columnas y tarjetas mediante la API.
- [x] Sincronizar arrastrar y soltar con el backend.
- [x] Implementar estados básicos de carga y error.
- [x] Evitar perder cambios locales ante respuestas fallidas conocidas.
- [x] Mantener el inicio de sesión simulada y el tablero persistente separados.

### Pruebas

- [x] Pruebas unitarias de cliente API y transformaciones.
- [x] Pruebas de integración frontend-backend.
- [x] Playwright para persistencia tras recargar.
- [x] Probar columnas renombradas, tarjetas editadas y tarjetas movidas.
- [x] Probar comportamiento ante API no disponible.

### Criterios de éxito

- [x] Recargar conserva todo el tablero guardado.
- [x] Cerrar y abrir el navegador conserva los datos del usuario.
- [x] Cada operación del tablero refleja el estado persistido.

## Parte 8: Conectividad con IA

- [x] Configurar una llamada mediante OpenRouter.
- [x] Leer `OPENROUTER_API_KEY` desde el entorno `.env`.
- [x] Añadir un endpoint backend simple para pruebas de IA.
- [x] Ejecutar una prueba controlada con la pregunta `2+2`.
- [x] Documentar el uso de un modelo gratuito publicado tras la indisponibilidad del modelo original.

### Pruebas

- [x] Prueba con clave disponible y respuesta esperada.
- [x] Prueba sin clave y respuesta de error controlada.
- [x] Prueba con respuesta o red no disponibles.
- [x] Verificar timeout y mensajes de error no sensibles.

### Criterios de éxito

- [x] El backend obtiene una respuesta válida de OpenRouter.
- [x] La prueba `2+2` confirma conectividad.
- [x] Los fallos no exponen la clave ni trazas innecesarias.

## Parte 9: Chat estructurado con IA

- [x] Crear un endpoint que reciba pregunta, historial y JSON del tablero.
- [x] Enviar siempre el estado actual completo del tablero con la pregunta.
- [x] Definir una salida estructurada con respuesta para el usuario.
- [x] Permitir una actualización opcional y validada del tablero.
- [x] Separar operaciones propuestas de operaciones aplicadas.
- [x] Aplicar el cambio al tablero únicamente si la salida estructurada es válida.
- [x] Persistir el tablero actualizado en SQLite.

### Pruebas

- [x] Prueba de creación de una tarjeta mediante lenguaje natural.
- [x] Prueba de edición de una tarjeta existente.
- [x] Prueba de movimiento de una tarjeta entre columnas.
- [x] Prueba de varias operaciones en una única petición.
- [x] Prueba sin actualización: la respuesta no modifica el tablero.
- [x] Prueba con JSON estructurado inválido o incompleto.
- [x] Prueba con identificadores inexistentes.
- [x] Prueba que incluye el historial de conversación.

### Criterios de éxito

- [x] El LLM devuelve únicamente el esquema definido.
- [x] Las operaciones válidas modifican el tablero persistente.
- [x] Las operaciones inválidas no producen cambios parciales.
- [x] La respuesta al usuario describe el resultado de forma coherente.

## Parte 10: Widget lateral de chat

- [x] Añadir un widget lateral atractivo con la paleta definida.
- [x] Mostrar el historial visible de la conversación.
- [x] Permitir enviar mensajes y mostrar estados de espera.
- [x] Enviar el tablero actual y el historial al endpoint de IA.
- [x] Mostrar la respuesta de texto devuelta por la IA.
- [x] Detectar una actualización del tablero y recargar o aplicar el estado recibido.
- [x] Mantener el widget usable sin ocultar el tablero.
- [x] Gestionar respuestas vacías o errores sin romper la interfaz.

### Pruebas

- [x] Playwright para enviar un mensaje y ver la respuesta.
- [x] Prueba de creación de tarjeta desde el chat.
- [x] Prueba de edición y movimiento desde el chat.
- [x] Prueba de varias operaciones en una única petición.
- [x] Verificar actualización automática visible del tablero.
- [x] Verificar historial tras recargar o navegar.
- [x] Prueba del estado sin conexión o sin respuesta de IA.

### Criterios de éxito

- [x] El chat permite intercambiar mensajes completos.
- [x] Las órdenes válidas modifican el tablero visible y persistido.
- [x] El usuario puede seguir usando las acciones manuales del tablero.
- [x] No quedan mensajes ni estados inválidos visibles.

