import { CSSProperties, FormEvent, ReactNode, useEffect, useMemo, useState } from "react";

const API_BASE = "http://127.0.0.1:8000/api";
const FOCUS_MINUTES = 25;
const FOCUS_SECONDS = FOCUS_MINUTES * 60;

type Task = { id: number; title: string; completed: boolean; created_at: string };
type Note = { id: number; title: string; content: string; created_at: string; updated_at: string };
type Bookmark = { id: number; title: string; url: string; created_at: string };

type IconName =
  | "bell"
  | "bookmark"
  | "check"
  | "check-circle"
  | "cloud-sun"
  | "file-text"
  | "github"
  | "layout-dashboard"
  | "menu"
  | "moon"
  | "plus"
  | "search"
  | "settings"
  | "sun"
  | "timer"
  | "trash";

const navItems: Array<[string, IconName]> = [
  ["Dashboard", "layout-dashboard"],
  ["Tasks", "check-circle"],
  ["Notes", "file-text"],
  ["Pomodoro", "timer"],
  ["Bookmarks", "bookmark"],
  ["GitHub", "github"],
  ["Weather", "cloud-sun"],
  ["Settings", "settings"],
];

const quotes = [
  "Small progress compounds into calm momentum.",
  "Do the clear thing first, then make it elegant.",
  "A focused hour can change the shape of the day.",
];

const taskMeta = [
  { priority: "High", due: "Today", category: "Build", color: "indigo" },
  { priority: "Medium", due: "Tomorrow", category: "Plan", color: "emerald" },
  { priority: "Low", due: "Friday", category: "Ops", color: "mint" },
] as const;

const mockGithub = { commits: 128, repositories: 14, contributions: 942, stars: 386 };
const mockWeather = { city: "Bengaluru", condition: "Clear focus", temperature: "72F", humidity: "48%", wind: "8 mph" };
const contributionCells = Array.from({ length: 49 }, (_, index) => (index * 7 + 11) % 5);
const languageDistribution = [
  { label: "TypeScript", value: 52, color: "#4F46E5" },
  { label: "Python", value: 28, color: "#10B981" },
  { label: "CSS", value: 20, color: "#F59E0B" },
];

function PremiumApp() {
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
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
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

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
  const completionPercentage = tasks.length === 0 ? 0 : Math.round((completedTasks / tasks.length) * 100);
  const dateLabel = useMemo(
    () => new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric" }).format(new Date()),
    [],
  );
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);
  const dailyQuote = quotes[new Date().getDay() % quotes.length];
  const todaysFocus = useMemo(() => tasks.find((task) => !task.completed)?.title ?? "Plan one meaningful win for today", [tasks]);

  async function api<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json", ...options?.headers },
      ...options,
    });
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      const [taskList, noteList, bookmarkList] = await Promise.all([api<Task[]>("/tasks"), api<Note[]>("/notes"), api<Bookmark[]>("/bookmarks")]);
      setTasks(taskList);
      setNotes(noteList);
      setBookmarks(bookmarkList);
    } catch {
      setError("Start the backend to load saved tasks, notes, and bookmarks.");
    } finally {
      setLoading(false);
    }
  }

  async function addTask(event: FormEvent) {
    event.preventDefault();
    const title = taskTitle.trim();
    if (!title) return;
    try {
      const task = await api<Task>("/tasks", { method: "POST", body: JSON.stringify({ title }) });
      setTasks((current) => [task, ...current]);
      setTaskTitle("");
      setError("");
      setToast("Task added");
    } catch {
      setError("Could not add task. Check that the backend is running.");
    }
  }

  async function toggleTask(task: Task) {
    try {
      const updated = await api<Task>(`/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify({ completed: !task.completed }) });
      setTasks((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setToast(updated.completed ? "Task completed" : "Task reopened");
    } catch {
      setError("Could not update task.");
    }
  }

  async function deleteTask(taskId: number) {
    try {
      await api<void>(`/tasks/${taskId}`, { method: "DELETE" });
      setTasks((current) => current.filter((task) => task.id !== taskId));
      setToast("Task deleted");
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
        const note = await api<Note>("/notes", { method: "POST", body: JSON.stringify({ title, content: noteDraft.content }) });
        setNotes((current) => [note, ...current]);
      } else {
        const note = await api<Note>(`/notes/${editingNoteId}`, { method: "PUT", body: JSON.stringify({ title, content: noteDraft.content }) });
        setNotes((current) => current.map((item) => (item.id === note.id ? note : item)));
      }
      setNoteDraft({ title: "", content: "" });
      setEditingNoteId(null);
      setError("");
      setToast(editingNoteId === null ? "Note created" : "Note saved");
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
      setToast("Note deleted");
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
      const bookmark = await api<Bookmark>("/bookmarks", { method: "POST", body: JSON.stringify({ title, url }) });
      setBookmarks((current) => [bookmark, ...current]);
      setBookmarkDraft({ title: "", url: "" });
      setError("");
      setToast("Bookmark saved");
    } catch {
      setError("Could not save bookmark.");
    }
  }

  async function deleteBookmark(bookmarkId: number) {
    try {
      await api<void>(`/bookmarks/${bookmarkId}`, { method: "DELETE" });
      setBookmarks((current) => current.filter((bookmark) => bookmark.id !== bookmarkId));
      setToast("Bookmark deleted");
    } catch {
      setError("Could not delete bookmark.");
    }
  }

  function resetTimer() {
    setTimerRunning(false);
    setTimerSeconds(FOCUS_SECONDS);
  }

  const timerMinutes = Math.floor(timerSeconds / 60).toString().padStart(2, "0");
  const timerRemainder = (timerSeconds % 60).toString().padStart(2, "0");
  const timerProgress = ((FOCUS_SECONDS - timerSeconds) / FOCUS_SECONDS) * 100;
  const focusSessions = Math.max(1, Math.floor(timerProgress / 25) + completedTasks);
  const noteCharacters = noteDraft.title.length + noteDraft.content.length;
  const timerCircumference = 2 * Math.PI * 104;
  const timerOffset = timerCircumference - (timerProgress / 100) * timerCircumference;

  return (
    <main className="app-shell min-h-screen text-[color:var(--text)] transition-colors duration-500">
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_20%_0%,rgba(45,212,191,0.18),transparent_30%),radial-gradient(circle_at_90%_10%,rgba(244,114,182,0.14),transparent_28%),linear-gradient(135deg,var(--bg-start),var(--bg-end))]" />
      {toast ? <div className="toast">{toast}</div> : null}
      <div className="flex min-h-screen">
        <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
          <div className="flex items-center gap-3 px-3">
            <div className="brand-mark">D</div>
            <div>
              <p className="text-sm font-bold leading-none">DevDash</p>
              <p className="mt-1 text-xs text-[color:var(--muted)]">Command center</p>
            </div>
          </div>
          <nav className="mt-8 space-y-1">
            {navItems.map(([label, icon]) => (
              <a className={`nav-item ${label === "Dashboard" ? "nav-item-active" : ""}`} href={`#${label.toLowerCase()}`} key={label} onClick={() => setSidebarOpen(false)}>
                <Icon name={icon} />
                <span>{label}</span>
              </a>
            ))}
          </nav>
          <div className="mt-auto rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface-2)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">Focus Score</p>
            <p className="mt-2 text-3xl font-bold">{completionPercentage}%</p>
            <div className="mt-3 h-2 rounded-full bg-[color:var(--track)]">
              <div className="h-full rounded-full bg-[color:var(--accent)] transition-all duration-700" style={{ width: `${completionPercentage}%` }} />
            </div>
            <div className="mt-5 border-t border-white/10 pt-4 text-xs text-slate-400">
              <p>Version 1.0</p>
              <p className="mt-1">Built with ❤️</p>
            </div>
          </div>
        </aside>

        {sidebarOpen ? <button className="mobile-scrim" onClick={() => setSidebarOpen(false)} type="button" aria-label="Close menu" /> : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="topbar">
            <div className="flex min-w-0 items-center gap-3">
              <button className="icon-button lg:hidden" onClick={() => setSidebarOpen(true)} type="button" aria-label="Open menu"><Icon name="menu" /></button>
              <div className="avatar">RD</div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{greeting}, Rohan</p>
                <p className="truncate text-xs text-[color:var(--muted)]">{dateLabel}</p>
              </div>
            </div>
            <label className="search-wrap">
              <Icon name="search" />
              <input placeholder="Search tasks, notes, links..." />
            </label>
            <div className="flex items-center gap-2">
              <button className="icon-button notification-button" type="button" aria-label="Notifications"><Icon name="bell" /><span className="notification-badge" /></button>
              <button className="icon-button" onClick={() => setDarkMode((current) => !current)} type="button" aria-label="Toggle dark mode"><Icon name={darkMode ? "sun" : "moon"} /></button>
              <button className="icon-button" type="button" aria-label="Settings"><Icon name="settings" /></button>
            </div>
          </header>

          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
            {error ? <div className="notice">{error}</div> : null}

            <section className="grid animate-rise gap-4 lg:grid-cols-[1.25fr_0.75fr]" id="dashboard">
              <div className="hero-card panel">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="eyebrow">{greeting}</p>
                    <h1 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Your premium workspace is ready.</h1>
                    <p className="mt-3 max-w-2xl text-[color:var(--muted)]">{dailyQuote}</p>
                  </div>
                  <div className="rounded-2xl border border-white/40 bg-white/35 px-4 py-3 text-right backdrop-blur dark:border-white/10 dark:bg-white/10">
                    <p className="text-xs text-[color:var(--muted)]">Complete</p>
                    <p className="text-3xl font-bold">{completionPercentage}%</p>
                  </div>
                </div>
                <div className="mt-8 grid gap-4 md:grid-cols-[1fr_220px]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">Today's focus</p>
                    <p className="mt-2 text-lg font-semibold">{todaysFocus}</p>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-[color:var(--muted)]"><span>{completedTasks} done</span><span>{openTasks} open</span></div>
                    <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/45 dark:bg-white/10">
                      <div className="h-full rounded-full bg-[color:var(--accent)] transition-all duration-700" style={{ width: `${completionPercentage}%` }} />
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                <Stat icon="check-circle" label="Open Tasks" progress={Math.max(12, 100 - completionPercentage)} trend="+12%" value={openTasks} />
                <Stat icon="file-text" label="Notes" progress={Math.min(100, notes.length * 18)} trend="+4 new" value={notes.length} />
                <Stat icon="bookmark" label="Bookmarks" progress={Math.min(100, bookmarks.length * 16)} trend="curated" value={bookmarks.length} />
              </div>
            </section>

            <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
              <div className="panel animate-rise" id="tasks">
                <SectionTitle icon="check-circle" kicker="Workflow" title="Task Manager" />
                <form className="mt-5 flex flex-col gap-3 sm:flex-row" onSubmit={addTask}>
                  <input className="input" onChange={(event) => setTaskTitle(event.target.value)} placeholder="Add a task" value={taskTitle} />
                  <button className="btn-primary sm:w-32" type="submit"><Icon name="plus" />Add</button>
                </form>
                <div className="mt-5 space-y-3">
                  {loading ? <SkeletonRows count={3} /> : null}
                  {!loading && tasks.map((task, index) => {
                    const meta = taskMeta[index % taskMeta.length];
                    return (
                      <div className={`task-row ${task.completed ? "task-row-complete" : ""}`} key={task.id}>
                        <label className="flex min-w-0 flex-1 items-center gap-3">
                          <input checked={task.completed} className="sr-only" onChange={() => void toggleTask(task)} type="checkbox" />
                          <span className="pretty-check" aria-hidden="true">{task.completed ? <Icon name="check" /> : null}</span>
                          <span className="min-w-0 flex-1">
                            <span className={task.completed ? "block truncate text-[color:var(--muted)] line-through" : "block truncate font-medium"}>{task.title}</span>
                            <span className="mt-2 flex flex-wrap gap-2 text-xs"><span className={`pill pill-${meta.color}`}>{meta.category}</span><span className="pill">{meta.priority}</span><span className="pill">Due {meta.due}</span></span>
                          </span>
                        </label>
                        <button className="btn-danger" onClick={() => void deleteTask(task.id)} type="button"><Icon name="trash" /></button>
                      </div>
                    );
                  })}
                  {!loading && tasks.length === 0 ? <EmptyState text="No tasks yet." /> : null}
                </div>
              </div>

              <div className="panel animate-rise" id="pomodoro">
                <SectionTitle icon="timer" kicker="Deep work" title="Pomodoro" />
                <div className="mt-6 grid items-center gap-6 md:grid-cols-[260px_1fr]">
                  <div className="flex justify-center">
                    <div className={`timer-ring ${timerSeconds === 0 ? "timer-complete" : ""}`}>
                      <svg className="timer-svg" viewBox="0 0 240 240" aria-hidden="true">
                        <circle className="timer-svg-track" cx="120" cy="120" r="104" />
                        <circle
                          className="timer-svg-progress"
                          cx="120"
                          cy="120"
                          r="104"
                          style={{ strokeDasharray: timerCircumference, strokeDashoffset: timerOffset } as CSSProperties}
                        />
                      </svg>
                      <div className="timer-face"><span>{timerMinutes}</span><span>:</span><span>{timerRemainder}</span><small>{timerSeconds === 0 ? "complete" : timerRunning ? "running" : "ready"}</small></div>
                    </div>
                  </div>
                  <div>
                    <div className="grid grid-cols-2 gap-3"><MiniMetric label="Sessions" value={focusSessions} /><MiniMetric label="Today" value={`${Math.max(0, Math.round(timerProgress))}%`} /></div>
                    <p className="mt-5 text-sm text-[color:var(--muted)]">Focus sessions follow your current timer progress and completed tasks.</p>
                    <div className="mt-5 grid grid-cols-3 gap-3"><button className="btn-primary" onClick={() => setTimerRunning(true)} type="button">Start</button><button className="btn-secondary" onClick={() => setTimerRunning(false)} type="button">Pause</button><button className="btn-secondary" onClick={resetTimer} type="button">Reset</button></div>
                  </div>
                </div>
              </div>
            </section>

            <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <div className="panel animate-rise" id="notes">
                <SectionTitle icon="file-text" kicker="Thinking" title="Notes" />
                <form className="mt-5 grid gap-3" onSubmit={saveNote}>
                  <input className="input" onChange={(event) => setNoteDraft((current) => ({ ...current, title: event.target.value }))} placeholder="Note title" value={noteDraft.title} />
                  <textarea
                    className="input min-h-36 resize-none"
                    onInput={(event) => {
                      event.currentTarget.style.height = "auto";
                      event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`;
                    }}
                    onChange={(event) => setNoteDraft((current) => ({ ...current, content: event.target.value }))}
                    placeholder="Write a note"
                    value={noteDraft.content}
                  />
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-[color:var(--muted)]">{noteCharacters}/5000 characters</p>
                    <div className="flex gap-3"><button className="btn-primary min-w-32" type="submit">{editingNoteId === null ? "Create" : "Save"}</button>{editingNoteId !== null ? <button className="btn-secondary min-w-32" onClick={() => { setEditingNoteId(null); setNoteDraft({ title: "", content: "" }); }} type="button">Cancel</button> : null}</div>
                  </div>
                </form>
                <div className="mt-6 grid gap-3 md:grid-cols-2">
                  {loading ? <SkeletonCards count={2} /> : null}
                  {!loading && notes.map((note) => (
                    <article className="note-card" key={note.id}>
                      <div className="flex items-start justify-between gap-3"><h3 className="truncate font-semibold">{note.title}</h3><span className="note-dot" /></div>
                      <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm text-[color:var(--muted)]">{note.content || "No extra details."}</p>
                      <div className="mt-5 flex gap-2"><button className="btn-secondary flex-1" onClick={() => editNote(note)} type="button">Edit</button><button className="btn-danger flex-1" onClick={() => void deleteNote(note.id)} type="button">Delete</button></div>
                    </article>
                  ))}
                  {!loading && notes.length === 0 ? <EmptyState text="No notes yet." /> : null}
                </div>
              </div>

              <div className="grid gap-6">
                <div className="panel animate-rise" id="bookmarks">
                  <SectionTitle icon="bookmark" kicker="Library" title="Bookmarks" />
                  <form className="mt-5 grid gap-3" onSubmit={addBookmark}>
                    <input className="input" onChange={(event) => setBookmarkDraft((current) => ({ ...current, title: event.target.value }))} placeholder="Link title" value={bookmarkDraft.title} />
                    <input className="input" onChange={(event) => setBookmarkDraft((current) => ({ ...current, url: event.target.value }))} placeholder="https://example.com" value={bookmarkDraft.url} />
                    <button className="btn-primary" type="submit"><Icon name="plus" />Save Link</button>
                  </form>
                  <div className="mt-5 space-y-3">
                    {loading ? <SkeletonRows count={2} /> : null}
                    {!loading && bookmarks.map((bookmark) => (
                      <div className="bookmark-row" key={bookmark.id}>
                        <div className="favicon">{bookmark.title.slice(0, 1).toUpperCase()}</div>
                        <a className="min-w-0 flex-1 truncate font-medium" href={bookmark.url} rel="noreferrer" target="_blank">{bookmark.title}</a>
                        <a className="btn-secondary compact" href={bookmark.url} rel="noreferrer" target="_blank">Open</a>
                        <button className="btn-danger compact" onClick={() => void deleteBookmark(bookmark.id)} type="button"><Icon name="trash" /></button>
                      </div>
                    ))}
                    {!loading && bookmarks.length === 0 ? <EmptyState text="No bookmarks yet." /> : null}
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-1">
                  <div className="panel animate-rise" id="github">
                    <SectionTitle icon="github" kicker="Mock insight" title="GitHub" />
                    <div className="mt-5 grid grid-cols-4 gap-3"><MiniMetric label="Repos" value={mockGithub.repositories} /><MiniMetric label="Commits" value={mockGithub.commits} /><MiniMetric label="Stars" value={mockGithub.stars} /><MiniMetric label="Contribs" value={mockGithub.contributions} /></div>
                    <div className="mt-5 contribution-grid">{contributionCells.map((level, index) => <span className={`contribution contribution-${level}`} key={index} />)}</div>
                    <div className="mt-5 flex h-24 items-end gap-2">{[34, 52, 41, 76, 68, 88, 61].map((height, index) => <span className="activity-bar" key={index} style={{ height: `${height}%` }} />)}</div>
                    <div className="language-card mt-5">
                      <div className="language-track">
                        {languageDistribution.map((language) => (
                          <span key={language.label} style={{ width: `${language.value}%`, background: language.color }} />
                        ))}
                      </div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-3">
                        {languageDistribution.map((language) => (
                          <p className="language-label" key={language.label}><span style={{ background: language.color }} />{language.label} {language.value}%</p>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="panel weather-card animate-rise" id="weather">
                    <SectionTitle icon="cloud-sun" kicker="Workspace" title="Weather" />
                    <div className="mt-5 flex items-center justify-between gap-4">
                      <div><p className="text-5xl font-bold tracking-tight">{mockWeather.temperature}</p><p className="mt-2 text-sm text-[color:var(--muted)]">{mockWeather.condition} in {mockWeather.city}</p></div>
                      <div className="weather-orb"><Icon name="cloud-sun" /></div>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-3"><MiniMetric label="Humidity" value={mockWeather.humidity} /><MiniMetric label="Wind" value={mockWeather.wind} /></div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

function SectionTitle({ icon, kicker, title }: { icon: IconName; kicker: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="section-icon"><Icon name={icon} /></div>
      <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">{kicker}</p><h2 className="mt-1 text-xl font-bold">{title}</h2></div>
    </div>
  );
}

function Stat({ icon, label, progress, trend, value }: { icon: IconName; label: string; progress: number; trend: string; value: number }) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <div className="stat-icon"><Icon name={icon} /></div>
        <div className="stat-ring" style={{ "--ring": `${progress}%` } as CSSProperties}><span>{Math.round(progress)}</span></div>
      </div>
      <p className="count-up mt-5 text-4xl font-bold tracking-tight">{value}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-sm text-[color:var(--muted)]">{label}</p>
        <span className="trend">{trend}</span>
      </div>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: ReactNode }) {
  return <div className="mini-metric"><p className="text-xs text-[color:var(--muted)]">{label}</p><p className="mt-1 text-lg font-bold">{value}</p></div>;
}

function EmptyState({ text }: { text: string }) {
  return <p className="empty-state">{text}</p>;
}

function SkeletonRows({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => <div className="skeleton-row" key={index} />);
}

function SkeletonCards({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => <div className="skeleton-card" key={index} />);
}

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 7h18s-3 0-3-7" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></>,
    bookmark: <path d="M6 3h12v18l-6-4-6 4z" />,
    check: <path d="m5 12 4 4L19 6" />,
    "check-circle": <><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m9 11 3 3L22 4" /></>,
    "cloud-sun": <><path d="M12 2v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="M20 12h2" /><path d="m19.07 4.93-1.41 1.41" /><path d="M15.5 12.5A4.5 4.5 0 1 0 7 15h9a3 3 0 0 0-.5-2.5Z" /><path d="M17 18H7a4 4 0 1 1 .8-7.92" /></>,
    "file-text": <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M8 13h8" /><path d="M8 17h6" /></>,
    github: <><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5a10.4 10.4 0 0 0-6 0C8 2 7 2 7 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 6 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65" /><path d="M9 18c-4.51 2-5-2-7-2" /></>,
    "layout-dashboard": <><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></>,
    menu: <><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></>,
    moon: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
    plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    search: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>,
    settings: <><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.51a2 2 0 0 1 1-1.72l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z" /><circle cx="12" cy="12" r="3" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" /></>,
    timer: <><path d="M10 2h4" /><path d="M12 14v-4" /><path d="M4 13a8 8 0 1 0 16 0 8 8 0 0 0-16 0Z" /></>,
    trash: <><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /></>,
  };
  return <svg aria-hidden="true" className="icon" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">{paths[name]}</svg>;
}

export default PremiumApp;
