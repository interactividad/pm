# AGENTS del frontend

## Estado actual

La carpeta contiene un MVP frontend construido con Next.js 16, React 19 y TypeScript.
Actualmente usa datos en memoria y no realiza llamadas HTTP ni autenticación.

## Stack

- Next.js App Router.
- Tailwind CSS y variables CSS globales.
- `@dnd-kit` para arrastrar y ordenar tarjetas.
- Vitest y Testing Library para unitarias.
- Playwright para pruebas de navegador.

## Comandos

- `npm install`: instala dependencias.
- `npm run dev`: inicia el servidor de desarrollo.
- `npm run build`: crea el build de Next.js.
- `npm run lint`: ejecuta ESLint.
- `npm run test:unit`: ejecuta pruebas Vitest.
- `npm run test:e2e`: ejecuta pruebas Playwright.
- `npm run test:all`: ejecuta unitarias y E2E.

## Archivos principales

- `src/app/page.tsx`: página raíz que renderiza `KanbanBoard`.
- `src/app/layout.tsx`: layout y fuentes.
- `src/app/globals.css`: paleta, variables y estilos globales.
- `src/components/KanbanBoard.tsx`: estado del tablero y coordinación DnD.
- `src/components/KanbanColumn.tsx`: columna, renombrado y creación de tarjetas.
- `src/components/KanbanCard.tsx`: tarjeta y eliminación.
- `src/components/NewCardForm.tsx`: formulario desplegable para crear tarjetas.
- `src/lib/kanban.ts`: tipos, datos iniciales y función `moveCard`.

## Estado funcional existente

- Muestra cinco columnas fijas de demostración.
- Permite renombrar columnas mediante inputs.
- Permite crear y eliminar tarjetas.
- Permite mover y reordenar tarjetas con arrastre.
- No tiene edición de tarjetas existente.
- No tiene pantalla de inicio de sesión.
- No tiene integración con API ni persistencia.
- No tiene widget de chat con IA.

## Convenciones

- Mantener componentes pequeños y explícitos.
- Mantener los tipos de tablero en `src/lib/kanban.ts`.
- Usar los test IDs existentes para las pruebas automatizadas.
- Reutilizar la paleta definida en `src/app/globals.css`.
- Mantener las rutas App Router sencillas.
- Añadir pruebas cercanas al comportamiento cambiado.
