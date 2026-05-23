# Backend

FastAPI backend for WebShield-ATO.

The backend receives privacy-safe browser telemetry, validates the event contract, stores demo session telemetry in memory, extracts behavioral features, and returns deterministic rule-based risk previews.

No database, ML training, external services, real authentication, or real payment processing are implemented in this PoC phase.

## Setup

From the repository root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python tests/test_contract_payloads.py
```

## Run

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## API Endpoints

- `GET /health`
- `POST /api/telemetry/window`
- `GET /api/risk/session/{session_id}`
- `GET /api/risk/features/{session_id}`
- `DELETE /api/telemetry/session/{session_id}`

## Health Check

```bash
curl http://localhost:8000/health
```

## Telemetry Window Test

```bash
curl -X POST http://localhost:8000/api/telemetry/window \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "demo-session-1",
    "events": [
      {
        "id": "e1",
        "sessionId": "demo-session-1",
        "ts": 1710000000000,
        "eventType": "keydown",
        "pageId": "login",
        "fieldBucket": "password",
        "keyBucket": "alpha",
        "deltaTMs": 40
      },
      {
        "id": "e2",
        "sessionId": "demo-session-1",
        "ts": 1710000000100,
        "eventType": "paste",
        "pageId": "login",
        "fieldBucket": "password",
        "pasteFlag": true
      },
      {
        "id": "e3",
        "sessionId": "demo-session-1",
        "ts": 1710000000200,
        "eventType": "login_attempt",
        "pageId": "login",
        "extra": {"suspicious_demo": true}
      }
    ]
  }'
```

## Risk Endpoints

```bash
curl http://localhost:8000/api/risk/session/demo-session-1
curl http://localhost:8000/api/risk/features/demo-session-1
curl http://localhost:8000/api/telemetry/session/demo-session-1
```

## Storage

Telemetry is stored only in an in-memory dictionary for the running FastAPI process. Each session is capped at 5000 events to avoid unbounded memory growth. Restarting the backend clears all telemetry.

## Privacy Contract

The backend accepts privacy-safe telemetry metadata only. Raw credentials, OTPs, full account numbers, and typed sensitive text should never be sent.

Accepted telemetry categories include event type, page id, field bucket, key bucket, timing deltas, normalized pointer coordinates, scroll deltas, visibility state, route page categories, and demo action flags.
