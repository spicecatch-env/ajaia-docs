# Task Manager

A small full-stack task manager built with React, Vite, FastAPI, and MongoDB.

## Features

- Create, edit, delete, and list tasks.
- Track task status and priority.
- Store tasks in MongoDB.
- Typed React frontend with a focused FastAPI API.

## Project Structure

```text
task-manager/
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── services/
│       ├── types/
│       ├── App.tsx
│       ├── main.tsx
│       └── index.css
├── backend/
│   ├── app/
│   │   ├── database/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── requirements.txt
│   └── .env
├── .gitignore
└── docker-compose.yml
```

## Run With Docker

```bash
cd task-manager
docker compose up --build
```

Frontend: `http://localhost:5173`

Backend API: `http://localhost:8000`

API docs: `http://localhost:8000/docs`

## Run Locally

Start MongoDB locally, then run the backend:

```bash
cd task-manager/backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Run the frontend:

```bash
cd task-manager/frontend
npm install
npm run dev
```

Set `VITE_API_BASE_URL` if your backend is not running on `http://localhost:8000`.
