# Sentinel Memory — Claude Instructions

## Project Goal

Build Sentinel Memory, an AI cybersecurity incident-response
agent using Hindsight persistent memory.

## Core Principle

Memory must be central to the application's value.

The agent should:

1. Receive a security incident.
2. Recall relevant historical incidents.
3. Analyze previous solutions and failures.
4. Generate a recommendation.
5. Receive the incident outcome.
6. Store the outcome and lesson in Hindsight.
7. Use that knowledge in future incidents.

## Architecture Principle

Android/Web Client
        ↓
FastAPI Backend
        ↓
AI Agent
        ↓
Hindsight + LLM

Never expose Hindsight or LLM API keys to the client.

## Development Rules

Before implementing a major feature:

1. Inspect the existing project.
2. Explain the proposed approach.
3. Identify files that will change.
4. Create a small implementation plan.
5. Implement only the requested feature.
6. Run relevant tests.
7. Report errors and remaining work.

Do not create unnecessary features.

Do not build the entire application at once.

## Security Rules

Never commit:

- API keys
- passwords
- .env files
- Hindsight credentials
- LLM credentials

## Hackathon Priorities

1. Innovation
2. Hindsight Memory
3. Technical Implementation
4. User Experience
5. Real-world Impact

## Current Development Phase

Planning and project setup only.

Do not implement the AI agent yet.
Do not implement Hindsight integration yet.
Do not implement the chatbot yet.
Do not implement Android yet.