import { CSSProperties, FormEvent, useEffect, useMemo, useState } from "react";

const API_BASE = "http://127.0.0.1:8000/api";
const FOCUS_MINUTES = 25;
const FOCUS_SECONDS = FOCUS_MINUTES * 60;

type Task = {
  id: number;
  title: string;
  completed: boolean;
  created_at: string;
};

type Note = {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

type Bookmark = {
  id: number;
  title: string;
  url: string;
  created_at: string;
};

const mockGithub = {
  commits: 128,
  repositories: 14,
  contributions: 942,
};

const mockWeather = {
  city: "Workspace",
  condition: "Clear focus",
  temperature: "72°F",
};

function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [noteDraft, setNoteDraft] = useState({ title: "", content: "" });
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [bookmarkDraft, setBookmarkDraft] = useState({ title: "", url: "" });
  const [timerSeconds, setTimerSeconds] = useState(FOCUS_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!timerRunning) return;

    const interval = window.setInterval(() => {
      setTimerSeconds((seconds) => {
        if (seconds <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const completedTasks = tasks.filter((task) => task.completed).length;
  const openTasks = tasks.length - completedTasks;

  const todaysFocus = useMemo(() => {
    const nextTask = tasks.find((task) => !task.completed);
    return nextTask?.title ?? "Plan one meaningful win for today";
  }, [tasks]);

  async function api<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }

  async function loadData() {
    try {
      setError("");
      const [taskList, noteList, bookmarkList] = await Promise.all([
        api<Task[]>("/tasks"),
        api<Note[]>("/notes"),
        api<Bookmark[]>("/bookmarks"),
      ]);
      setTasks(taskList);
      setNotes(noteList);
      setBookmarks(bookmarkList);
    } catch {
      setError("Start the backend to load saved tasks, notes, and bookmarks.");
    }
  }

  async function addTask(event: FormEvent) {
    event.preventDefault();
    const title = taskTitle.trim();
    if (!title) return;

    try {
      const task = await api<Task>("/tasks", {
        method: "POST",
        body: JSON.stringify({ title }),
      });
      setTasks((current) => [task, ...current]);
      setTaskTitle("");
      setError("");
    } catch {
      setError("Could not add task. Check that the backend is running.");
    }
  }

  async function toggleTask(task: Task) {
    try {
      const updated = await api<Task>(`/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: !task.completed }),
      });
      setTasks((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch {
      setError("Could not update task.");
    }
  }

  async function deleteTask(taskId: number) {
    try {
      await api<void>(`/tasks/${taskId}`, { method: "DELETE" });
      setTasks((current) => current.filter((task) => task.id !== taskId));
    } catch {
      setError("Could not delete task.");
    }
  }

  async function saveNote(event: FormEvent) {
    event.preventDefault();
    const title = noteDraft.title.trim();
    if (!title) return;

    try {
      if (editingNoteId === null) {
        const note = await api<Note>("/notes", {
          method: "POST",
          body: JSON.stringify({ title, content: noteDraft.content }),
        });
        setNotes((current) => [note, ...current]);
      } else {
        const note = await api<Note>(`/notes/${editingNoteId}`, {
          method: "PUT",
          body: JSON.stringify({ title, content: noteDraft.content }),
        });
        setNotes((current) =>
          current.map((item) => (item.id === note.id ? note : item)),
        );
      }
      setNoteDraft({ title: "", content: "" });
      setEditingNoteId(null);
      setError("");
    } catch {
      setError("Could not save note.");
    }
  }

  function editNote(note: Note) {
    setEditingNoteId(note.id);
    setNoteDraft({ title: note.title, content: note.content });
  }

  async function deleteNote(noteId: number) {
    try {
      await api<void>(`/notes/${noteId}`, { method: "DELETE" });
      setNotes((current) => current.filter((note) => note.id !== noteId));
      if (editingNoteId === noteId) {
        setEditingNoteId(null);
        setNoteDraft({ title: "", content: "" });
      }
    } catch {
      setError("Could not delete note.");
    }
  }

  async function addBookmark(event: FormEvent) {
    event.preventDefault();
    const title = bookmarkDraft.title.trim();
    const url = bookmarkDraft.url.trim();
    if (!title || !url) return;

    try {
      const bookmark = await api<Bookmark>("/bookmarks", {
        method: "POST",
        body: JSON.stringify({ title, url }),
      });
      setBookmarks((current) => [bookmark, ...current]);
      setBookmarkDraft({ title: "", url: "" });
      setError("");
    } catch {
      setError("Could not save bookmark.");
    }
  }

  async function deleteBookmark(bookmarkId: number) {
    try {
      await api<void>(`/bookmarks/${bookmarkId}`, { method: "DELETE" });
      setBookmarks((current) =>
        current.filter((bookmark) => bookmark.id !== bookmarkId),
      );
    } catch {
      setError("Could not delete bookmark.");
    }
  }

  function resetTimer() {
    setTimerRunning(false);
    setTimerSeconds(FOCUS_SECONDS);
  }

  const timerMinutes = Math.floor(timerSeconds / 60)
    .toString()
    .padStart(2, "0");
  const timerRemainder = (timerSeconds % 60).toString().padStart(2, "0");
  const timerProgress = ((FOCUS_SECONDS - timerSeconds) / FOCUS_SECONDS) * 100;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950 transition dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
              Developer Productivity Dashboard
            </p>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">DevDash</h1>
          </div>
          <button
            className="btn-secondary w-full sm:w-auto"
            onClick={() => setDarkMode((current) => !current)}
            type="button"
          >
            {darkMode ? "Light Mode" : "Dark Mode"}
          </button>
        </header>

        {error ? <div className="notice">{error}</div> : null}

        <section className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="panel bg-gradient-to-br from-white to-teal-50 dark:from-slate-900 dark:to-slate-900">
            <p className="text-sm font-semibold text-teal-700 dark:text-teal-300">
              Good to see you.
            </p>
            <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
              Today is a strong day to ship something small and useful.
            </h2>
            <p className="mt-3 max-w-2xl text-slate-600 dark:text-slate-300">
              Current focus: <span className="font-semibold">{todaysFocus}</span>
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            <Stat label="Open Tasks" value={openTasks} />
            <Stat label="Notes" value={notes.length} />
            <Stat label="Bookmarks" value={bookmarks.length} />
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          <div className="panel">
            <SectionTitle title="Task Manager" />
            <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={addTask}>
              <input
                className="input"
                onChange={(event) => setTaskTitle(event.target.value)}
                placeholder="Add a task"
                value={taskTitle}
              />
              <button className="btn-primary sm:w-32" type="submit">
                Add
              </button>
            </form>
            <div className="mt-4 space-y-3">
              {tasks.map((task) => (
                <div className="item-row" key={task.id}>
                  <label className="flex min-w-0 flex-1 items-center gap-3">
                    <input
                      checked={task.completed}
                      className="h-5 w-5 accent-teal-600"
                      onChange={() => void toggleTask(task)}
                      type="checkbox"
                    />
                    <span
                      className={
                        task.completed
                          ? "truncate text-slate-400 line-through"
                          : "truncate"
                      }
                    >
                      {task.title}
                    </span>
                  </label>
                  <button
                    className="btn-danger"
                    onClick={() => void deleteTask(task.id)}
                    type="button"
                  >
                    Delete
                  </button>
                </div>
              ))}
              {tasks.length === 0 ? <EmptyState text="No tasks yet." /> : null}
            </div>
          </div>

          <div className="panel">
            <SectionTitle title="Pomodoro Timer" />
            <div className="mt-6 flex flex-col items-center gap-5">
              <div
                className="timer-ring"
                style={{ "--progress": `${timerProgress}%` } as CSSProperties}
              >
                <div className="timer-face">
                  <span>{timerMinutes}</span>
                  <span>:</span>
                  <span>{timerRemainder}</span>
                </div>
              </div>
              <div className="flex w-full flex-col gap-3 sm:flex-row">
                <button
                  className="btn-primary flex-1"
                  onClick={() => setTimerRunning(true)}
                  type="button"
                >
                  Start
                </button>
                <button
                  className="btn-secondary flex-1"
                  onClick={() => setTimerRunning(false)}
                  type="button"
                >
                  Pause
                </button>
                <button className="btn-secondary flex-1" onClick={resetTimer} type="button">
                  Reset
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="panel">
            <SectionTitle title="Notes" />
            <form className="mt-4 grid gap-3" onSubmit={saveNote}>
              <input
                className="input"
                onChange={(event) =>
                  setNoteDraft((current) => ({ ...current, title: event.target.value }))
                }
                placeholder="Note title"
                value={noteDraft.title}
              />
              <textarea
                className="input min-h-28 resize-y"
                onChange={(event) =>
                  setNoteDraft((current) => ({ ...current, content: event.target.value }))
                }
                placeholder="Write a note"
                value={noteDraft.content}
              />
              <div className="flex flex-col gap-3 sm:flex-row">
                <button className="btn-primary sm:w-36" type="submit">
                  {editingNoteId === null ? "Create" : "Save"}
                </button>
                {editingNoteId !== null ? (
                  <button
                    className="btn-secondary sm:w-36"
                    onClick={() => {
                      setEditingNoteId(null);
                      setNoteDraft({ title: "", content: "" });
                    }}
                    type="button"
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
            </form>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {notes.map((note) => (
                <article className="note-card" key={note.id}>
                  <h3 className="truncate font-semibold">{note.title}</h3>
                  <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                    {note.content || "No extra details."}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button className="btn-secondary flex-1" onClick={() => editNote(note)} type="button">
                      Edit
                    </button>
                    <button
                      className="btn-danger flex-1"
                      onClick={() => void deleteNote(note.id)}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
              {notes.length === 0 ? <EmptyState text="No notes yet." /> : null}
            </div>
          </div>

          <div className="grid gap-6">
            <div className="panel">
              <SectionTitle title="Bookmarks" />
              <form className="mt-4 grid gap-3" onSubmit={addBookmark}>
                <input
                  className="input"
                  onChange={(event) =>
                    setBookmarkDraft((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Link title"
                  value={bookmarkDraft.title}
                />
                <input
                  className="input"
                  onChange={(event) =>
                    setBookmarkDraft((current) => ({
                      ...current,
                      url: event.target.value,
                    }))
                  }
                  placeholder="https://example.com"
                  value={bookmarkDraft.url}
                />
                <button className="btn-primary" type="submit">
                  Save Link
                </button>
              </form>
              <div className="mt-4 space-y-3">
                {bookmarks.map((bookmark) => (
                  <div className="item-row" key={bookmark.id}>
                    <a
                      className="min-w-0 flex-1 truncate font-medium text-teal-700 hover:underline dark:text-teal-300"
                      href={bookmark.url}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {bookmark.title}
                    </a>
                    <button
                      className="btn-danger"
                      onClick={() => void deleteBookmark(bookmark.id)}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {bookmarks.length === 0 ? <EmptyState text="No bookmarks yet." /> : null}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-1">
              <div className="panel">
                <SectionTitle title="GitHub" />
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <Stat label="Commits" value={mockGithub.commits} />
                  <Stat label="Repos" value={mockGithub.repositories} />
                  <Stat label="Contribs" value={mockGithub.contributions} />
                </div>
              </div>

              <div className="panel">
                <SectionTitle title="Weather" />
                <div className="mt-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-3xl font-bold">{mockWeather.temperature}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {mockWeather.condition}
                    </p>
                  </div>
                  <div className="rounded-full bg-amber-200 px-5 py-4 text-3xl dark:bg-amber-300">
                    ☀
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <h2 className="text-xl font-bold">{title}</h2>;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900">
      <p className="text-2xl font-bold">{value}</p>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{label}</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
      {text}
    </p>
  );
}

export default App;
