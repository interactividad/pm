import pytest
from fastapi.testclient import TestClient

import backend.database as database
from backend.main import app


@pytest.fixture(autouse=True)
def temp_database(tmp_path, monkeypatch):
    monkeypatch.setattr(database, "DATABASE_PATH", tmp_path / "copilot_pm.sqlite3")
    database.init_db()


def test_health():
    client = TestClient(app)
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_read_initial_board():
    client = TestClient(app)
    response = client.get("/api/boards/user")
    assert response.status_code == 200
    board = response.json()
    assert len(board["columns"]) == 5
    assert board["cards"]["card-1"]["title"] == "Alinear temas de la hoja de ruta"


def test_rename_column():
    client = TestClient(app)
    response = client.patch(
        "/api/boards/user/columns/col-backlog",
        json={"title": "Ideas"},
    )
    assert response.status_code == 200
    assert response.json()["columns"][0]["title"] == "Ideas"


def test_create_edit_move_and_delete_card():
    client = TestClient(app)
    created = client.post(
        "/api/boards/user/columns/col-backlog/cards",
        json={"title": "Test card", "details": "Test details"},
    )
    assert created.status_code == 200
    card = created.json()

    edited = client.patch(
        f"/api/boards/user/cards/{card['id']}",
        json={"title": "Edited card", "details": "Edited details"},
    )
    assert edited.status_code == 200
    assert edited.json()["cards"][card["id"]]["title"] == "Edited card"

    moved = client.patch(
        f"/api/boards/user/cards/{card['id']}/move",
        json={"columnId": "col-done", "position": 0},
    )
    assert moved.status_code == 200
    board = moved.json()
    assert card["id"] in board["columns"][4]["cardIds"]

    deleted = client.delete(f"/api/boards/user/cards/{card['id']}")
    assert deleted.status_code == 200
    assert card["id"] not in deleted.json()["cards"]


def test_ai_2_plus_2(monkeypatch):
    monkeypatch.setattr(
        "backend.main.call_openrouter",
        lambda messages: "4",
    )
    client = TestClient(app)
    response = client.post("/api/ai/test")
    assert response.status_code == 200
    assert response.json() == {"answer": "4"}


def test_ai_chat_without_board_update(monkeypatch):
    monkeypatch.setattr(
        "backend.main.call_openrouter",
        lambda messages, response_format=None: '{"answer":"No changes.","boardUpdate":null}',
    )
    client = TestClient(app)
    response = client.post(
        "/api/ai/chat",
        json={"message": "How is the board?", "history": []},
    )
    assert response.status_code == 200
    assert response.json()["answer"] == "No changes."
    assert response.json()["boardUpdate"] is None


def test_ai_chat_applies_board_update(monkeypatch):
    board = database.get_board("user")
    board["columns"][0]["title"] = "Ideas"

    import json

    monkeypatch.setattr(
        "backend.main.call_openrouter",
        lambda messages, response_format=None: json.dumps(
            {"answer": "Renamed the first column.", "boardUpdate": board}
        ),
    )
    client = TestClient(app)
    response = client.post(
        "/api/ai/chat",
        json={"message": "Rename Backlog to Ideas", "history": []},
    )
    assert response.status_code == 200
    assert response.json()["boardUpdate"]["columns"][0]["title"] == "Ideas"


def test_ai_chat_create_edit_and_move_in_one_update(monkeypatch):
    board = database.get_board("user")
    board["cards"]["card-1"]["title"] = "Edited roadmap"
    board["columns"][0]["cardIds"].remove("card-1")
    board["columns"][4]["cardIds"].insert(0, "card-1")
    board["cards"]["card-created"] = {
        "id": "card-created",
        "title": "Created by AI",
        "details": "Created in a single update",
    }
    board["columns"][0]["cardIds"].append("card-created")

    import json

    monkeypatch.setattr(
        "backend.main.call_openrouter",
        lambda messages, response_format=None: json.dumps(
            {"answer": "Updated multiple cards.", "boardUpdate": board}
        ),
    )
    client = TestClient(app)
    response = client.post(
        "/api/ai/chat",
        json={"message": "Edit, create, and move cards", "history": []},
    )
    assert response.status_code == 200
    updated = response.json()["boardUpdate"]
    assert updated["cards"]["card-1"]["title"] == "Edited roadmap"
    assert "card-1" in updated["columns"][4]["cardIds"]
    assert "card-created" in updated["columns"][0]["cardIds"]


def test_ai_chat_rejects_invalid_json(monkeypatch):
    monkeypatch.setattr(
        "backend.main.call_openrouter",
        lambda messages, response_format=None: "not json",
    )
    client = TestClient(app)
    response = client.post(
        "/api/ai/chat",
        json={"message": "Break the response", "history": []},
    )
    assert response.status_code == 502
