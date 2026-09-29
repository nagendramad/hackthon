# Sentinel Memory

AI-Powered Cybersecurity Incident Response Agent with Persistent Memory.

## Hackathon

HackWithHyderabad 3.0

## Quick Start

### Backend

```bash
cd sentinel-memory/backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

Open `http://localhost:8000/` in your browser.

### Android

Open `sentinel-memory/android/` in Android Studio and run on emulator.

## Demo

See `docs/demo_script.md` for the before/after memory demonstration.

## Project Structure

```
sentinel-memory/
├── backend/
│   ├── agents/
│   ├── api/
│   ├── models/
│   ├── services/
│   ├── scripts/
│   ├── tests/
│   └── main.py
├── frontend/
├── android/
├── data/
│   └── incidents/
└── docs/
```

## Key Features

- AI agent analyzes incidents using organizational memory
- Hindsight RETAIN/RECALL/REFLECT integration
- Learning loop: outcomes become future recommendations
- Memory visualization: timeline, lessons, successes, failures
- Web interface: dashboard, incidents, memory explorer, chat
- Android app: Kotlin + Jetpack Compose
