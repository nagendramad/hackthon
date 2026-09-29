# Sentinel Memory Demo Script

## Demo Scenario: Before/After Memory

### Scene 1 — First Incident: PowerShell Attack
1. Open browser to `http://localhost:8000/`
2. Go to **Incidents** tab
3. Click **Analyze** on incident `INC-001` (Encoded PowerShell execution on WS-104)
4. Agent recommends:
   - Isolate endpoint
   - Investigate further
5. Show that memory is empty or generic

### Scene 2 — Record Outcome
1. Analyst records outcome:
   - Action: Endpoint isolation
   - Result: FAILED
   - Notes: Attacker continued using valid service token
   - Lesson: Combine isolation with token revocation for service accounts
2. System stores lesson in Hindsight

### Scene 3 — Second Incident: Same Attack Pattern
1. Go to **Incidents** tab
2. Click **Analyze** on incident `INC-021` (Suspicious PowerShell again with service account)
3. Agent searches Hindsight and finds INC-001 lesson
4. Agent recommends:
   - Isolate endpoint
   - **Revoke service token** (new - learned from INC-001)
   - Investigate outbound traffic
   - Review authentication logs
5. Show explanation: "Previous isolation failed because token remained valid"

### Key Message
"The recommendation changed because the agent remembered what happened last time."

This demonstrates the core innovation: **an incident-response agent that learns from previous incidents.**

## Running the Demo

### Backend
```bash
cd sentinel-memory/backend
python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend
Open `http://localhost:8000/` in browser

### Android
Open `android/` in Android Studio and run on emulator
