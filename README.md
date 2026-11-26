# MindCare 2.0 — AI-Powered Cognitive Wellness Platform

MindCare 2.0 is a cognitive wellness platform designed for older adults in India and their caregivers.

> **Wellness Notice:** MindCare supports cognitive wellness through interactive activities. It is not a medical diagnostic or treatment tool.

## Features
- **Patient Portal**: Simple daily dashboard, 5 playable cognitive games (Memory Match, Pattern Recognition, Attention Challenge, Number Sequence, Object Recall), Progress charts, Reminders, and Accessibility/Language settings.
- **Caregiver Portal**: Overview, Patient Activity Log, Performance Trends vs. personal baseline, and AI Insights (Recommendations & Patterns to Review).
- **Multilingual**: English, Hindi (हिन्दी), and Marathi (मराठी) across navigation, games, and dashboards.
- **FastAPI AI/ML Backend**: Rule-based baseline + optional Random Forest recommender, statistical baseline + Isolation Forest pattern detection.
- **Supabase PostgreSQL + RLS**: Complete schema and Row Level Security migration in `supabase/migrations/001_initial_schema.sql`, with automatic **Local Demo Mode** when `.env` credentials are not configured.

## Quick Start

### 1. Frontend
```bash
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`. In Local Demo Mode, use the **Demo as Patient (Asha Deshmukh)** or **Demo as Caregiver (Rohan Deshmukh)** buttons on the login screen.

### 2. Backend (FastAPI AI/ML)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 3. Run Backend Tests
```bash
cd backend
pytest -v
```
