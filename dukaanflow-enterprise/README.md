# DukaanFlow Enterprise

Voice-first supermarket operations and workflow management platform for the **Scaler × Wispr Flow – India Runs on Voice** hackathon.

## Overview

DukaanFlow Enterprise enables supermarket employees to report operational issues, communicate updates, and create actionable tasks using natural language voice dictation powered by **Wispr Flow**. The application uses AI-powered natural language processing to convert employee descriptions into structured operational records.

## Features

### Core Modules
- **Voice-Assisted Reporting** - Wispr Flow dictation into text fields with AI-powered extraction
- **Goods Receiving Discrepancy Management** - Track invoice vs received quantities
- **Damaged/Expired Product Reporting** - Quality control workflow
- **Equipment Maintenance Management** - Ticket creation and tracking
- **Shelf Replenishment** - Empty shelf reporting and task assignment
- **Shift Handover Management** - Structured shift transitions with AI parsing
- **Task Assignment & Tracking** - Full task lifecycle management
- **Approval Workflows** - Manager/supervisor authorization for critical actions
- **Analytics Dashboard** - Operational insights and trends

### Technical Highlights
- **Wispr Flow Integration** - External voice dictation app inserts text directly into focused fields
- **AI-Powered NLP** - Intent classification and entity extraction from natural language
- **Role-Based Access Control** - Employee, Supervisor, Manager, Admin roles
- **Audit Logging** - Complete action history for compliance
- **Multi-Store Support** - Designed for supermarket chains

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + Vite, Tailwind CSS, Recharts |
| Backend | Python FastAPI, SQLAlchemy ORM |
| Database | MySQL 8.0 |
| Authentication | JWT with bcrypt |
| AI/NLP | OpenAI GPT-4o-mini (configurable) |
| Voice Input | Wispr Flow Desktop Application |
| Charts | Recharts |

## Project Structure

```
dukaanflow-enterprise/
├── backend/
│   ├── app/
│   │   ├── api/v1/          # API routes (auth, reports, tasks, etc.)
│   │   ├── core/            # Config, database, security, exceptions
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # AI service, business logic
│   │   └── main.py          # FastAPI application entry
│   ├── scripts/             # Database initialization
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Page components
│   │   ├── context/         # React context (Auth)
│   │   ├── services/        # API client
│   │   ├── hooks/           # Custom hooks
│   │   └── styles/          # Tailwind styles
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── docker-compose.yml       # MySQL + Redis
└── README.md
```

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- MySQL 8.0 (or Docker)
- Wispr Flow Desktop App (for voice dictation)

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your database URL and API keys

# Initialize database with demo data
python scripts/init_db.py

# Start development server
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### Database with Docker

```bash
# Start MySQL and Redis
docker-compose up -d

# Verify database is ready
docker-compose logs mysql
```

## Production Deployment

The production Compose stack builds a FastAPI image and a static Nginx frontend, runs MySQL, applies Alembic migrations before starting the API, and serves the app on port 80. Put TLS in front of the frontend with your hosting provider or a reverse proxy.

1. Install Docker Engine and Docker Compose v2 on the deployment host.
2. Copy `.env.production.example` to `.env` and replace every placeholder. Set `CORS_ORIGINS` to the exact public site origin. `DATABASE_URL` must use the same app username, password, and database as the MySQL variables. URL-encode reserved characters in the URL password.
3. Generate a unique application signing key and strong MySQL passwords. For example, use `python -c "import secrets; print(secrets.token_urlsafe(48))"` for `SECRET_KEY`.
4. Start the stack from the repository root:

   ```bash
   docker compose up --build -d
   docker compose ps
   docker compose logs -f backend
   ```

5. Create the first administrator interactively. The password is prompted and is not stored in the image or source:

   ```bash
   docker compose exec backend python scripts/create_admin.py
   ```

6. Visit the configured `HTTP_PORT`, then create the store’s departments and staff accounts from the admin UI. Add an HTTPS reverse proxy and set `CORS_ORIGINS` to the HTTPS origin before exposing the site publicly.

### Database Migrations

Alembic’s baseline migration creates the current schema, including notification storage. Compose runs `alembic upgrade head` before launching the backend. For local development, initialize an empty database with:

```bash
cd backend
alembic upgrade head
```

After changing a model, create and review a migration before deploying it:

```bash
cd backend
alembic revision --autogenerate -m "describe the schema change"
alembic upgrade head
```

Keep migration files under `backend/migrations/versions` in source control. Back up production data before applying schema changes. `backend/scripts/init_db.py` seeds public demo accounts and sample records for local demos; do not run it against production.

### Production Configuration

Production startup requires `ENVIRONMENT=production`, `DEBUG=false`, a unique `SECRET_KEY` with at least 32 characters, an explicit non-wildcard `CORS_ORIGINS` list, and a server database URL. The API refuses to start in production with the development SQLite fallback or placeholder signing key. Keep `.env` outside version control and rotate credentials through the deployment secret store.

## Demo Credentials

After running `init_db.py`:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@dukaanflow.com | admin123 |
| Manager | manager@dukaanflow.com | manager123 |
| Supervisor | receiving.sup@dukaanflow.com | supervisor123 |
| Employee | inventory.emp@dukaanflow.com | employee123 |

## Wispr Flow Setup

1. Download and install [Wispr Flow Desktop App](https://wisprflow.ai)
2. Open DukaanFlow in browser
3. Navigate to **Create Report** page
4. Click **"Dictate"** button to focus the textarea
3. Start speaking - Wispr Flow inserts text automatically
4. Review and edit transcribed text
5. Click **"Analyze & Extract Information"** for AI processing

### Supported Voice Commands Examples

- *"We received 50 cartons of cooking oil but invoice says 55. Five cartons missing from supplier ABC."*
- *"Record 12 damaged biscuit packets from aisle six."*
- *"The freezer in dairy section is not cooling properly."*
- *"Three replenishment tasks pending, freezer issue unresolved, milk delivery expected at 6 PM."*

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/me` - Current user info

### Reports
- `POST /api/v1/ai/parse-report` - AI text parsing
- `POST /api/v1/reports` - Create report
- `GET /api/v1/reports` - List reports
- `GET /api/v1/reports/{id}` - Get report details
- `POST /api/v1/reports/{id}/approve` - Approve/reject report

### Tasks
- `GET /api/v1/tasks` - List tasks
- `GET /api/v1/tasks/my-tasks` - Current user's tasks
- `PATCH /api/v1/tasks/{id}` - Update task status
- `POST /api/v1/tasks/{id}/assign` - Assign or unassign a teammate

### Handovers
- `POST /api/v1/handovers` - Create handover
- `GET /api/v1/handovers` - List handovers
- `POST /api/v1/handovers/parse-handover` - Parse handover text
- `PATCH /api/v1/handovers/{id}/items/{item_id}` - Assign or update a follow-up

### Notifications
- `GET /api/v1/notifications` - List urgent report, task assignment, and overdue task alerts
- `PATCH /api/v1/notifications/{id}/read` - Mark an alert as read

### Analytics
- `GET /api/v1/analytics/summary` - Dashboard analytics

## Environment Variables

Key variables in `.env`:

```env
DATABASE_URL=mysql+pymysql://user:pass@localhost:3306/dukaanflow
SECRET_KEY=your-secret-key-min-32-chars
OPENAI_API_KEY=your-openai-key
OPENAI_MODEL=gpt-4o-mini
CORS_ORIGINS=["http://localhost:5173"]
```

## Development

### Backend Tests
```bash
cd backend
pytest -v
```

### Frontend Lint
```bash
cd frontend
npm run lint
```

### Database Migrations
```bash
cd backend
alembic revision --autogenerate -m "description"
alembic upgrade head
```

## Hackathon Demo Flow

1. **Login** as Employee (inventory.emp@dukaanflow.com)
2. **Create Report** - Click "Dictate", speak: *"We received 50 cartons of cooking oil but invoice says 55. Five cartons missing from supplier ABC."*
3. **AI Analysis** - Click "Analyze & Extract Information" to see structured extraction
4. **Review & Submit** - Confirm extracted data, submit report
5. **Login** as Supervisor (receiving.sup@dukaanflow.com)
6. **Approvals** - Review pending report, approve to create task
7. **Tasks** - View assigned task, update status to "In Progress" then "Completed"
8. **Analytics** - View dashboard with real-time metrics
9. **Shift Handover** - Create handover with voice: *"Three replenishment tasks pending, freezer issue unresolved, milk delivery expected at 6 PM"*

## License

MIT License - Built for Scaler × Wispr Flow Hackathon
