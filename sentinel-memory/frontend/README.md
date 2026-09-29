# Sentinel Memory Frontend

AI-Powered Cybersecurity Incident Response Agent - Web Interface

## Quick Start

1. Start the backend server:
   ```bash
   cd backend
   python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

2. Open your browser and navigate to:
   ```
   http://localhost:8000
   ```

## Features

- **Dashboard**: View incident statistics and recent incidents
- **Incidents**: Create and manage security incidents
- **Memory Explorer**: Search historical incidents and lessons learned
- **Agent Chat**: Interact with the Sentinel AI agent

## Pages

### Dashboard
- Overview of incident statistics (Critical, High, Medium, Resolved)
- Recent incidents list with severity indicators

### Incidents
- Create new security incidents
- View incident details
- Analyze incidents with AI
- View associated memories

### Memory Explorer
- Search organizational memory
- View historical incidents and lessons learned

### Agent Chat
- Ask Sentinel questions about incidents
- Get AI-powered recommendations
- Learn from historical experiences
