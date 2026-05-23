# WebShield-ATO: Internet-Banking Account-Takeover Shield

WebShield-ATO is a browser-based behavioral authentication and adaptive risk-scoring Proof-of-Concept for detecting account takeover during login and post-login banking actions.

## What The PoC Demonstrates

- Mock internet banking UI
- Privacy-preserving browser telemetry SDK
- Backend telemetry ingestion
- Feature extraction
- Rule-based risk scoring
- Risk dashboard
- Demo scenarios: genuine user, stolen credentials, and post-login fraud

## Architecture

```text
Frontend -> Telemetry SDK -> FastAPI backend -> Feature extraction -> Risk scoring -> Policy decision -> Dashboard
```

## Clone And Run

Backend:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python tests/test_contract_payloads.py
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

## Local URLs

- Frontend: http://localhost:5173
- Backend health: http://localhost:8000/health

## Remote SSH Note

If running on a remote server, forward ports `5173` and `8000`, or use VS Code port forwarding.

## Privacy Note

WebShield-ATO is designed to avoid sensitive-value capture:

- No raw passwords
- No OTPs
- No typed sensitive text
- Only timing, field buckets, key buckets, normalized pointer data, and route/action metadata

## Demo Scenarios

- **Genuine User**: low risk / allow
- **Stolen Credentials**: password paste and suspicious context / step-up
- **Post-Login Fraud**: new beneficiary and high-value transfer / delay or block

## Important Limitation

This is a hackathon PoC using mock data and deterministic/rule-based scoring. It is not a production banking system.
