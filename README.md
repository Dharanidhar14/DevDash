# DevDash

<p align="center">
  <strong>A polished full-stack productivity dashboard for developers.</strong>
</p>

<p align="center">
  DevDash combines tasks, notes, Pomodoro focus sessions, bookmarks, GitHub-style insights, and weather into one modern SaaS-inspired workspace.
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111827">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white">
  <img alt="License" src="https://img.shields.io/badge/License-MIT-4F46E5?style=flat-square">
</p>

## Overview

DevDash is a beginner-friendly full-stack dashboard built with React, TypeScript, Vite, Tailwind CSS, FastAPI, and SQLite. It is designed to feel like a premium SaaS product while keeping the architecture simple, readable, and easy to extend.

## Features

- Premium dashboard with greeting, daily quote, focus summary, progress tracking, and responsive layout
- Task manager with create, complete, delete, priority badges, due-date labels, and category colors
- Notes workspace with create, edit, delete, character count, and polished note cards
- Pomodoro timer with 25-minute sessions, start/pause/reset controls, and animated progress ring
- Bookmark manager with saved links, favicons, open actions, and delete controls
- Mock GitHub panel with repository stats, contribution heatmap, activity bars, and language distribution
- Mock weather card with temperature, humidity, wind, location, and visual hierarchy
- Dark mode, glass UI, soft shadows, skeleton loading states, and toast notifications
- FastAPI backend with SQLite persistence for tasks, notes, and bookmarks

## Screenshots

Screenshots can be added here once the app is running locally.

```text
docs/screenshots/dashboard.png
docs/screenshots/tasks-notes.png
docs/screenshots/mobile.png
```

Suggested screenshots:

- Desktop dashboard overview
- Tasks, notes, and Pomodoro sections
- Mobile responsive sidebar and dashboard
- Dark mode view

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS, custom CSS animations |
| Backend | FastAPI, Uvicorn |
| Database | SQLite |
| Tooling | npm, TypeScript compiler |

## Installation

### Prerequisites

- Node.js 18 or newer
- Python 3.10 or newer
- npm

### 1. Clone the repository

```bash
git clone https://github.com/your-username/devdash.git
cd devdash
```

### 2. Start the backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

The API runs at:

```text
http://127.0.0.1:8000
```

Health check:

```text
http://127.0.0.1:8000/api/health
```

### 3. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The app runs at:

```text
http://127.0.0.1:5173
```

### 4. Build the frontend

```bash
cd frontend
npm run build
```

## Project Structure

```text
DevDash/
|-- backend/
|   |-- main.py              # FastAPI app, API routes, SQLite setup
|   |-- requirements.txt     # Python dependencies
|   `-- devdash.db           # Local SQLite database, created/used by the app
|-- frontend/
|   |-- src/
|   |   |-- main.tsx         # React entry point
|   |   |-- PremiumApp.tsx   # Main dashboard UI
|   |   |-- App.tsx          # Earlier app version kept as reference
|   |   `-- styles.css       # Tailwind layers and custom UI styling
|   |-- index.html
|   |-- package.json
|   |-- tailwind.config.js
|   |-- tsconfig.json
|   `-- vite.config.js
|-- GUIDE.txt
`-- README.md
```

## API Summary

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Check backend status |
| `GET` | `/api/tasks` | List tasks |
| `POST` | `/api/tasks` | Create a task |
| `PATCH` | `/api/tasks/{task_id}` | Update task completion |
| `DELETE` | `/api/tasks/{task_id}` | Delete a task |
| `GET` | `/api/notes` | List notes |
| `POST` | `/api/notes` | Create a note |
| `PUT` | `/api/notes/{note_id}` | Update a note |
| `DELETE` | `/api/notes/{note_id}` | Delete a note |
| `GET` | `/api/bookmarks` | List bookmarks |
| `POST` | `/api/bookmarks` | Create a bookmark |
| `DELETE` | `/api/bookmarks/{bookmark_id}` | Delete a bookmark |

## Future Improvements

- Add authentication and user profiles
- Replace mock GitHub data with GitHub API integration
- Replace mock weather data with a weather provider
- Add task priorities and due dates to the backend schema
- Add tags, search, and filtering across tasks, notes, and bookmarks
- Add dashboard customization and draggable widgets
- Add automated tests for API routes and frontend interactions
- Add screenshot assets and deployment instructions

## License

This project is licensed under the MIT License. Add a `LICENSE` file before publishing the repository publicly.
