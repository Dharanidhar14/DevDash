from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
import sqlite3
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


DB_PATH = Path(__file__).with_name("devdash.db")


def get_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return dict(row)


def init_db() -> None:
    with get_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                completed INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS bookmarks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                url TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="DevDash API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)


class TaskUpdate(BaseModel):
    completed: bool


class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    content: str = Field(default="", max_length=5000)


class NoteUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    content: str = Field(default="", max_length=5000)


class BookmarkCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    url: str = Field(min_length=1, max_length=500)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/tasks")
def list_tasks() -> list[dict[str, Any]]:
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT id, title, completed, created_at FROM tasks ORDER BY id DESC"
        ).fetchall()
    return [{**row_to_dict(row), "completed": bool(row["completed"])} for row in rows]


@app.post("/api/tasks", status_code=201)
def create_task(payload: TaskCreate) -> dict[str, Any]:
    with get_connection() as connection:
        cursor = connection.execute(
            "INSERT INTO tasks (title, completed, created_at) VALUES (?, 0, ?)",
            (payload.title.strip(), now_iso()),
        )
        task_id = cursor.lastrowid
        row = connection.execute(
            "SELECT id, title, completed, created_at FROM tasks WHERE id = ?", (task_id,)
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=500, detail="Task was not created")
    return {**row_to_dict(row), "completed": bool(row["completed"])}


@app.patch("/api/tasks/{task_id}")
def update_task(task_id: int, payload: TaskUpdate) -> dict[str, Any]:
    with get_connection() as connection:
        connection.execute(
            "UPDATE tasks SET completed = ? WHERE id = ?",
            (1 if payload.completed else 0, task_id),
        )
        row = connection.execute(
            "SELECT id, title, completed, created_at FROM tasks WHERE id = ?", (task_id,)
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return {**row_to_dict(row), "completed": bool(row["completed"])}


@app.delete("/api/tasks/{task_id}", status_code=204)
def delete_task(task_id: int) -> None:
    with get_connection() as connection:
        cursor = connection.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Task not found")


@app.get("/api/notes")
def list_notes() -> list[dict[str, Any]]:
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT id, title, content, created_at, updated_at
            FROM notes
            ORDER BY updated_at DESC, id DESC
            """
        ).fetchall()
    return [row_to_dict(row) for row in rows]


@app.post("/api/notes", status_code=201)
def create_note(payload: NoteCreate) -> dict[str, Any]:
    timestamp = now_iso()
    with get_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO notes (title, content, created_at, updated_at)
            VALUES (?, ?, ?, ?)
            """,
            (payload.title.strip(), payload.content, timestamp, timestamp),
        )
        note_id = cursor.lastrowid
        row = connection.execute(
            """
            SELECT id, title, content, created_at, updated_at
            FROM notes
            WHERE id = ?
            """,
            (note_id,),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=500, detail="Note was not created")
    return row_to_dict(row)


@app.put("/api/notes/{note_id}")
def update_note(note_id: int, payload: NoteUpdate) -> dict[str, Any]:
    with get_connection() as connection:
        connection.execute(
            """
            UPDATE notes
            SET title = ?, content = ?, updated_at = ?
            WHERE id = ?
            """,
            (payload.title.strip(), payload.content, now_iso(), note_id),
        )
        row = connection.execute(
            """
            SELECT id, title, content, created_at, updated_at
            FROM notes
            WHERE id = ?
            """,
            (note_id,),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Note not found")
    return row_to_dict(row)


@app.delete("/api/notes/{note_id}", status_code=204)
def delete_note(note_id: int) -> None:
    with get_connection() as connection:
        cursor = connection.execute("DELETE FROM notes WHERE id = ?", (note_id,))
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Note not found")


@app.get("/api/bookmarks")
def list_bookmarks() -> list[dict[str, Any]]:
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT id, title, url, created_at FROM bookmarks ORDER BY id DESC"
        ).fetchall()
    return [row_to_dict(row) for row in rows]


@app.post("/api/bookmarks", status_code=201)
def create_bookmark(payload: BookmarkCreate) -> dict[str, Any]:
    with get_connection() as connection:
        cursor = connection.execute(
            "INSERT INTO bookmarks (title, url, created_at) VALUES (?, ?, ?)",
            (payload.title.strip(), payload.url.strip(), now_iso()),
        )
        bookmark_id = cursor.lastrowid
        row = connection.execute(
            "SELECT id, title, url, created_at FROM bookmarks WHERE id = ?",
            (bookmark_id,),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=500, detail="Bookmark was not created")
    return row_to_dict(row)


@app.delete("/api/bookmarks/{bookmark_id}", status_code=204)
def delete_bookmark(bookmark_id: int) -> None:
    with get_connection() as connection:
        cursor = connection.execute("DELETE FROM bookmarks WHERE id = ?", (bookmark_id,))
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Bookmark not found")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
