# TruthBeTold

TruthBeTold is a claim-verification dashboard. A user submits a health, disaster, or social claim; the backend gathers web evidence with SerpAPI, evaluates it with Google Gemini, and displays a credibility score, verdict, explanation, and source links.

## What it does

- Collects web evidence using SerpAPI.
- Evaluates the evidence with Gemini.
- Shows a claim as **Verified**, **Disputed**, or **False** with a score out of 100.
- Displays the sources used in the result.
- Includes clearly labelled pre-existing sample claims for demonstration.
- Keeps the activity area focused on the four verification stages instead of duplicating every internal event.

## Technology

- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: Flask and Python
- AI: Google Gemini, with CrewAI support for agent orchestration
- Evidence search: SerpAPI

## Run locally

### 1. Install requirements

Use two VS Code terminals from the project folder.

```bash
npm install
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Configure API keys

Copy the template and add your own keys:

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` and set:

```env
GOOGLE_API_KEY=your_google_gemini_api_key
SERPAPI_API_KEY=your_serpapi_api_key
API_PORT=5001
```

`backend/.env` is ignored by Git and must never be uploaded.

### 3. Start the backend

```bash
source .venv/bin/activate
cd backend
API_PORT=5001 python app.py
```

### 4. Start the frontend

In a second terminal, from the project root:

```bash
npm run dev:frontend
```

Open the local address Vite prints, normally `http://localhost:5173`.

If the virtual environment is active, `npm run dev` starts both services.

## Verification flow

1. The dashboard sends the claim and its category to the Flask API.
2. The backend runs several targeted searches through SerpAPI and removes duplicate URLs.
3. Gemini assesses the evidence and returns a verdict, score, and explanation.
4. The result and its citations are stored in memory for the active session and shown in the dashboard.

If a provider is unavailable or rate-limited, the backend returns an evidence-based fallback result. Treat a **Disputed** result as inconclusive and verify it with an official source.

## Sample claims

The dashboard starts with three **Pre-existing sample** claims. They are illustrative, have fixed saved results, and are separate from claims submitted during the current session. Restarting the backend resets all in-memory claims.

## Checks

```bash
npx tsc --noEmit --incremental false
cd backend && ../.venv/bin/python -m pytest tests/test_agents.py -q
```

## Security

- API keys belong only in `backend/.env`.
- Do not put keys, passwords, tokens, private certificates, or service-account files in source code.
- Before pushing, use `git status --ignored` to confirm that `backend/.env`, `.venv`, `node_modules`, and build files are excluded.
