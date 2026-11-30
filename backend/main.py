from pathlib import Path
from uuid import uuid4
import json

import httpx
from fastapi import FastAPI
from fastapi import HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ValidationError

from backend.database import (
    create_card,
    delete_card,
    edit_card,
    get_board,
    init_db,
    move_card,
    rename_column,
    replace_board,
)
from backend.ai import call_openrouter

app = FastAPI(title="Copilot PM")


class ColumnUpdate(BaseModel):
    title: str


class CardCreate(BaseModel):
    id: str | None = None
    title: str
    details: str = ""


class CardUpdate(BaseModel):
    title: str
    details: str = ""


class CardMove(BaseModel):
    columnId: str
    position: int = 0


class CardData(BaseModel):
    id: str
    title: str
    details: str


class ColumnData(BaseModel):
    id: str
    title: str
    cardIds: list[str]


class BoardData(BaseModel):
    id: str
    columns: list[ColumnData]
    cards: dict[str, CardData]


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = []


init_db()


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/ai/test")
def test_ai():
    try:
        answer = call_openrouter(
            [{"role": "user", "content": "Answer with only the number. What is 2+2?"}]
        )
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except (httpx.HTTPError, KeyError, IndexError) as error:
        raise HTTPException(status_code=502, detail="OpenRouter request failed") from error
    return {"answer": answer}


@app.post("/api/ai/chat")
def chat(request: ChatRequest):
    board = get_board("user")
    if board is None:
        raise HTTPException(status_code=404, detail="Board not found")

    system = (
        "Respond always in Spanish. Return only valid JSON with this shape: "
        '{"answer":"text","boardUpdate":null or a complete BoardData object}. '
        "The boardUpdate, when present, must include id, columns, and cards. "
        "Use existing column ids and card ids for edits or moves. "
        "Use a new card id for creations. "
        "Do not invent columns. "
        f"Current board: {json.dumps(board, ensure_ascii=False)}"
    )
    messages = [{"role": "system", "content": system}]
    messages.extend(
        {"role": message.role, "content": message.content}
        for message in request.history
    )
    messages.append({"role": "user", "content": request.message})

    try:
        content = call_openrouter(
            messages,
            response_format={"type": "json_object"},
        )
        result = json.loads(content)
        answer = result["answer"]
        board_update = result.get("boardUpdate")
    except (httpx.HTTPError, KeyError, IndexError, json.JSONDecodeError) as error:
        raise HTTPException(status_code=502, detail="AI response was unavailable or invalid") from error
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error

    if board_update is not None:
        try:
            validated = BoardData.model_validate(board_update)
        except ValidationError as error:
            raise HTTPException(status_code=502, detail="AI board update was invalid") from error
        if not replace_board("user", validated.model_dump()):
            raise HTTPException(status_code=404, detail="Board not found")
        board = get_board("user")
        applied_update = board
    else:
        applied_update = None

    return {"answer": answer, "boardUpdate": applied_update}


@app.get("/api/boards/{username}")
def read_board(username: str):
    board = get_board(username)
    if board is None:
        raise HTTPException(status_code=404, detail="Board not found")
    return board


@app.put("/api/boards/{username}")
def update_board(username: str, board: BoardData):
    if not replace_board(username, board.model_dump()):
        raise HTTPException(status_code=404, detail="Board not found")
    return get_board(username)


@app.patch("/api/boards/{username}/columns/{column_id}")
def update_column(username: str, column_id: str, update: ColumnUpdate):
    title = update.title.strip()
    if not title:
        raise HTTPException(status_code=422, detail="Column title is required")
    if not rename_column(username, column_id, title):
        raise HTTPException(status_code=404, detail="Column not found")
    return get_board(username)


@app.post("/api/boards/{username}/columns/{column_id}/cards")
def add_card(username: str, column_id: str, update: CardCreate):
    card_id = update.id or f"card-{uuid4().hex[:12]}"
    card = create_card(username, column_id, update.title, update.details, card_id)
    if card is None:
        raise HTTPException(status_code=404, detail="Column not found")
    return card


@app.patch("/api/boards/{username}/cards/{card_id}")
def update_card(username: str, card_id: str, update: CardUpdate):
    if not edit_card(username, card_id, update.title, update.details):
        raise HTTPException(status_code=404, detail="Card not found")
    return get_board(username)


@app.delete("/api/boards/{username}/cards/{card_id}")
def remove_card(username: str, card_id: str):
    if not delete_card(username, card_id):
        raise HTTPException(status_code=404, detail="Card not found")
    return get_board(username)


@app.patch("/api/boards/{username}/cards/{card_id}/move")
def move_board_card(username: str, card_id: str, update: CardMove):
    if not move_card(username, card_id, update.columnId, update.position):
        raise HTTPException(status_code=404, detail="Card or column not found")
    return get_board(username)


static_dir = Path(__file__).resolve().parent.parent / "static"
app.mount("/", StaticFiles(directory=static_dir, html=True, check_dir=False), name="static")
