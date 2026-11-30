# AGENTS del backend

## Stack

- Python 3.13.
- FastAPI.
- Uvicorn.
- `uv` para dependencias y ejecución.
- SQLite se añadirá en fases posteriores.

## Archivos

- `main.py`: aplicación FastAPI y archivos estáticos.
- `test_main.py`: pruebas básicas de API.

## Comandos

- `uv run uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000`
- `uv run pytest`
