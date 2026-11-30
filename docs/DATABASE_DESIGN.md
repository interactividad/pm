# Diseño de persistencia SQLite

## Alcance

El MVP persiste un único tablero por usuario. La base permitirá varios usuarios sin activar registro ni autenticación completa.

## Entidades

- `users`: identifica cada usuario futuro. El MVP crea únicamente `user`.
- `boards`: pertenece a un usuario y contiene un único tablero en el MVP.
- `columns`: pertenece a un tablero. Tiene título y posición.
- `cards`: pertenece a una columna. Tiene título, detalles y posición.

## Relaciones

- `boards.user_id -> users.id`, único por usuario.
- `columns.board_id -> boards.id`.
- `cards.column_id -> columns.id`.

## Esquema SQL propuesto

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE
);

CREATE TABLE boards (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE columns (
  id TEXT PRIMARY KEY,
  board_id TEXT NOT NULL,
  title TEXT NOT NULL,
  position INTEGER NOT NULL,
  FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE,
  UNIQUE (board_id, position)
);

CREATE TABLE cards (
  id TEXT PRIMARY KEY,
  column_id TEXT NOT NOT NULL,
  title TEXT NOT NULL,
  details TEXT NOT NULL,
  position INTEGER NOT NOT NULL,
  FOREIGN KEY (column_id) REFERENCES columns(id) ON DELETE CASCADE,
  UNIQUE (column_id, position)
);
```

## Inicialización

La aplicación crea `copilot_pm.sqlite3` si no existe y ejecuta el esquema al arrancar. También crea el usuario `user` y su tablero con las cinco columnas iniciales si no existen.

## Convenciones

- Los identificadores son UUID o cadenas compatibles con los existentes en el frontend.
- Las posiciones empiezan en cero.
- Mover una tarjeta actualiza su `column_id` y las posiciones afectadas.
- Renombrar una columna modifica únicamente `title`.
- El frontend no expone ni requiere contraseñas almacenadas.
