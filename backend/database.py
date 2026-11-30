import os
import sqlite3
from pathlib import Path

DATABASE_PATH = Path(os.getenv("COPILOT_PM_DB_PATH", "data/copilot_pm.sqlite3"))

INITIAL_COLUMNS = [
    ("col-backlog", "Pendientes"),
    ("col-discovery", "Descubrimiento"),
    ("col-progress", "En curso"),
    ("col-review", "Revisión"),
    ("col-done", "Completadas"),
]

INITIAL_CARDS = [
    ("card-1", "Alinear temas de la hoja de ruta", "Redactar temas trimestrales con declaraciones de impacto y métricas.", "col-backlog", 0),
    ("card-2", "Recopilar señales de clientes", "Revisar etiquetas de soporte, notas comerciales y comentarios de abandono.", "col-backlog", 1),
    ("card-3", "Crear prototipo de analítica", "Esbozar el diseño inicial del panel y los principales desgloses.", "col-discovery", 0),
    ("card-4", "Afinar el lenguaje de estados", "Estandarizar las etiquetas y el tono de las columnas.", "col-progress", 0),
    ("card-5", "Diseñar la tarjeta", "Añadir jerarquía y espaciado para listas densas.", "col-progress", 1),
    ("card-6", "Probar microinteracciones", "Verificar estados de pasar el cursor, foco y carga.", "col-review", 0),
    ("card-7", "Publicar página de marketing", "Texto final aprobado y paquete de recursos entregado.", "col-done", 0),
    ("card-8", "Cerrar sprint de incorporación", "Documentar las novedades y compartirlas internamente.", "col-done", 1),
]


def connect():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db():
    with connect() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
              id TEXT PRIMARY KEY,
              username TEXT NOT NULL UNIQUE
            );
            CREATE TABLE IF NOT EXISTS boards (
              id TEXT PRIMARY KEY,
              user_id TEXT NOT NULL UNIQUE,
              FOREIGN KEY (user_id) REFERENCES users(id)
            );
            CREATE TABLE IF NOT EXISTS columns (
              id TEXT PRIMARY KEY,
              board_id TEXT NOT NULL,
              title TEXT NOT NULL,
              position INTEGER NOT NULL,
              FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE,
              UNIQUE (board_id, position)
            );
            CREATE TABLE IF NOT EXISTS cards (
              id TEXT PRIMARY KEY,
              column_id TEXT NOT NULL,
              title TEXT NOT NULL,
              details TEXT NOT NULL,
              position INTEGER NOT NULL,
              FOREIGN KEY (column_id) REFERENCES columns(id) ON DELETE CASCADE,
              UNIQUE (column_id, position)
            );
            """
        )

        connection.execute(
            "INSERT OR IGNORE INTO users (id, username) VALUES (?, ?)",
            ("user", "user"),
        )
        connection.execute(
            "INSERT OR IGNORE INTO boards (id, user_id) VALUES (?, ?)",
            ("board-user", "user"),
        )

        for position, (column_id, title) in enumerate(INITIAL_COLUMNS):
            connection.execute(
                """
                INSERT OR IGNORE INTO columns (id, board_id, title, position)
                VALUES (?, ?, ?, ?)
                """,
                (column_id, "board-user", title, position),
            )

        for card_id, title, details, column_id, position in INITIAL_CARDS:
            connection.execute(
                """
                INSERT OR IGNORE INTO cards
                  (id, column_id, title, details, position)
                VALUES (?, ?, ?, ?, ?)
                """,
                (card_id, column_id, title, details, position),
            )

        column_translations = {
            "Backlog": "Pendientes",
            "Discovery": "Descubrimiento",
            "In Progress": "En curso",
            "Review": "Revisión",
            "Done": "Completadas",
        }
        for old_title, new_title in column_translations.items():
            connection.execute(
                "UPDATE columns SET title = ? WHERE board_id = ? AND title = ?",
                (new_title, "board-user", old_title),
            )

        card_translations = dict(zip(
            [
                "Align roadmap themes",
                "Gather customer signals",
                "Prototype analytics view",
                "Refine status language",
                "Design card layout",
                "QA micro-interactions",
                "Ship marketing page",
                "Close onboarding sprint",
            ],
            [
                ("Alinear temas de la hoja de ruta", "Redactar temas trimestrales con declaraciones de impacto y métricas."),
                ("Recopilar señales de clientes", "Revisar etiquetas de soporte, notas comerciales y comentarios de abandono."),
                ("Crear prototipo de analítica", "Esbozar el diseño inicial del panel y los principales desgloses."),
                ("Afinar el lenguaje de estados", "Estandarizar las etiquetas y el tono de las columnas."),
                ("Diseñar la tarjeta", "Añadir jerarquía y espaciado para listas densas."),
                ("Probar microinteracciones", "Verificar estados de pasar el cursor, foco y carga."),
                ("Publicar página de marketing", "Texto final aprobado y paquete de recursos entregado."),
                ("Cerrar sprint de incorporación", "Documentar las novedades y compartirlas internamente."),
            ],
        ))
        for old_title, (new_title, new_details) in card_translations.items():
            connection.execute(
                "UPDATE cards SET title = ?, details = ? WHERE title = ?",
                (new_title, new_details, old_title),
            )


def get_board(username):
    with connect() as connection:
        board = connection.execute(
            """
            SELECT boards.id
            FROM boards
            JOIN users ON users.id = boards.user_id
            WHERE users.username = ?
            """,
            (username,),
        ).fetchone()
        if board is None:
            return None

        columns = connection.execute(
            """
            SELECT id, title
            FROM columns
            WHERE board_id = ?
            ORDER BY position
            """,
            (board["id"],),
        ).fetchall()

        cards = connection.execute(
            """
            SELECT cards.id, cards.title, cards.details
            FROM cards
            JOIN columns ON columns.id = cards.column_id
            WHERE columns.board_id = ?
            ORDER BY columns.position, cards.position
            """,
            (board["id"],),
        ).fetchall()

        card_map = {card["id"]: dict(card) for card in cards}
        result_columns = []
        for column in columns:
            column_cards = connection.execute(
                """
                SELECT id
                FROM cards
                WHERE column_id = ?
                ORDER BY position
                """,
                (column["id"],),
            ).fetchall()
            result_columns.append(
                {
                    "id": column["id"],
                    "title": column["title"],
                    "cardIds": [card["id"] for card in column_cards],
                }
            )

        return {"id": board["id"], "columns": result_columns, "cards": card_map}


def rename_column(username, column_id, title):
    with connect() as connection:
        board = connection.execute(
            """
            SELECT boards.id
            FROM boards
            JOIN users ON users.id = boards.user_id
            WHERE users.username = ?
            """,
            (username,),
        ).fetchone()
        if board is None:
            return False
        cursor = connection.execute(
            "UPDATE columns SET title = ? WHERE id = ? AND board_id = ?",
            (title, column_id, board["id"]),
        )
        return cursor.rowcount == 1


def create_card(username, column_id, title, details, card_id):
    with connect() as connection:
        board = connection.execute(
            """
            SELECT boards.id
            FROM boards
            JOIN users ON users.id = boards.user_id
            WHERE users.username = ?
            """,
            (username,),
        ).fetchone()
        if board is None:
            return None
        column = connection.execute(
            "SELECT id FROM columns WHERE id = ? AND board_id = ?",
            (column_id, board["id"]),
        ).fetchone()
        if column is None:
            return None
        position = connection.execute(
            "SELECT COALESCE(MAX(position) + 1, 0) AS position FROM cards WHERE column_id = ?",
            (column_id,),
        ).fetchone()["position"]
        connection.execute(
            """
            INSERT INTO cards (id, column_id, title, details, position)
            VALUES (?, ?, ?, ?, ?)
            """,
            (card_id, column_id, title, details, position),
        )
        return {"id": card_id, "title": title, "details": details}


def edit_card(username, card_id, title, details):
    with connect() as connection:
        cursor = connection.execute(
            """
            UPDATE cards
            SET title = ?, details = ?
            WHERE id = ? AND column_id IN (
              SELECT columns.id
              FROM columns
              JOIN boards ON boards.id = columns.board_id
              JOIN users ON users.id = boards.user_id
              WHERE users.username = ?
            )
            """,
            (title, details, card_id, username),
        )
        return cursor.rowcount == 1


def delete_card(username, card_id):
    with connect() as connection:
        cursor = connection.execute(
            """
            DELETE FROM cards
            WHERE id = ? AND column_id IN (
              SELECT columns.id
              FROM columns
              JOIN boards ON boards.id = columns.board_id
              JOIN users ON users.id = boards.user_id
              WHERE users.username = ?
            )
            """,
            (card_id, username),
        )
        return cursor.rowcount == 1


def move_card(username, card_id, target_column_id, position):
    with connect() as connection:
        card = connection.execute(
            """
            SELECT cards.id, cards.column_id
            FROM cards
            JOIN columns ON columns.id = cards.column_id
            JOIN boards ON boards.id = columns.board_id
            JOIN users ON users.id = boards.user_id
            WHERE users.username = ? AND cards.id = ?
            """,
            (username, card_id),
        ).fetchone()
        target = connection.execute(
            """
            SELECT columns.id
            FROM columns
            JOIN boards ON boards.id = columns.board_id
            JOIN users ON users.id = boards.user_id
            WHERE users.username = ? AND columns.id = ?
            """,
            (username, target_column_id),
        ).fetchone()
        if card is None or target is None:
            return False

        source_column_id = card["column_id"]
        if source_column_id == target_column_id:
            ordered = connection.execute(
                "SELECT id FROM cards WHERE column_id = ? AND id != ? ORDER BY position",
                (source_column_id, card_id),
            ).fetchall()
            insert_at = min(max(position, 0), len(ordered))
            ordered.insert(insert_at, {"id": card_id})
            affected = [row["id"] for row in ordered]
            for temp_index, affected_id in enumerate(affected):
                connection.execute(
                    "UPDATE cards SET position = ? WHERE id = ?",
                    (-temp_index - 1, affected_id),
                )
            for final_index, affected_id in enumerate(affected):
                connection.execute(
                    "UPDATE cards SET position = ? WHERE id = ?",
                    (final_index, affected_id),
                )
        else:
            source_cards = connection.execute(
                "SELECT id FROM cards WHERE column_id = ? AND id != ? ORDER BY position",
                (source_column_id, card_id),
            ).fetchall()
            target_cards = connection.execute(
                "SELECT id FROM cards WHERE column_id = ? ORDER BY position",
                (target_column_id,),
            ).fetchall()

            insert_at = min(max(position, 0), len(target_cards))
            target_cards.insert(insert_at, {"id": card_id})

            for temp_index, source_card in enumerate(source_cards):
                connection.execute(
                    "UPDATE cards SET position = ? WHERE id = ?",
                    (-temp_index - 1, source_card["id"]),
                )
            for temp_index, target_card in enumerate(target_cards):
                connection.execute(
                    "UPDATE cards SET position = ? WHERE id = ?",
                    (-temp_index - 100, target_card["id"]),
                )
            connection.execute(
                "UPDATE cards SET column_id = ? WHERE id = ?",
                (target_column_id, card_id),
            )
            for final_index, source_card in enumerate(source_cards):
                connection.execute(
                    "UPDATE cards SET position = ? WHERE id = ?",
                    (final_index, source_card["id"]),
                )
            for final_index, target_card in enumerate(target_cards):
                connection.execute(
                    "UPDATE cards SET column_id = ?, position = ? WHERE id = ?",
                    (target_column_id, final_index, target_card["id"]),
                )
        return True


def replace_board(username, board):
    with connect() as connection:
        board_row = connection.execute(
            """
            SELECT boards.id
            FROM boards
            JOIN users ON users.id = boards.user_id
            WHERE users.username = ?
            """,
            (username,),
        ).fetchone()
        if board_row is None:
            return False

        board_id = board_row["id"]
        connection.execute("DELETE FROM cards WHERE column_id IN (SELECT id FROM columns WHERE board_id = ?)", (board_id,))
        connection.execute("DELETE FROM columns WHERE board_id = ?", (board_id,))

        for position, column in enumerate(board["columns"]):
            connection.execute(
                "INSERT INTO columns (id, board_id, title, position) VALUES (?, ?, ?, ?)",
                (column["id"], board_id, column["title"], position),
            )
            for card_position, card_id in enumerate(column["cardIds"]):
                card = board["cards"][card_id]
                connection.execute(
                    """
                    INSERT INTO cards (id, column_id, title, details, position)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (card_id, column["id"], card["title"], card["details"], card_position),
                )
        return True
