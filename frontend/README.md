# Frontend

React + Vite + TypeScript demo frontend for the WebShield-ATO hackathon PoC.

This module is a mock internet-banking experience that demonstrates continuous post-login account-takeover risk evaluation. It uses local React state, localStorage, and optional backend telemetry/risk preview calls. No real authentication or payment processing is implemented.

## Setup And Run

From the repository root:

```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

Expected local URL:

```text
http://localhost:5173/
```

## Backend Configuration

The default backend URL is:

```text
http://localhost:8000
```

To override it, copy `.env.example` to `.env` and set:

```bash
VITE_API_BASE_URL=http://localhost:8000
```

## Telemetry SDK

The browser telemetry SDK captures privacy-preserving behavioral metadata for the demo:

- Keyboard event types with safe key buckets such as `alpha`, `digit`, `backspace`, and `enter`
- Safe field buckets such as `customer_id`, `password`, `amount`, `beneficiary`, and `ifsc`
- Key timing deltas and paste-nearby flags
- Mouse event types with normalized viewport coordinates only
- Scroll deltas
- Focus, blur, visibility changes, and route/page transitions
- Custom demo events for login, beneficiary creation, transfer submission, and policy display

The SDK does not capture or store raw passwords, OTPs, typed text, raw key values from password fields, full account numbers, beneficiary names as telemetry values, query parameters, or raw screen coordinates.

The collapsible **Telemetry** debug panel shows safe metadata only: session id, capture status, event count, backend connection state, latest flush result, and recent event metadata.

## Demo Scenarios

The **Demo Scenario** panel controls the judge demo flow:

- **Genuine User**: natural login and normal navigation. Expected decision: allow. Expected score: `0-25`.
- **Stolen Credentials**: valid password but suspicious context, password-paste marker, and abnormal behavior. Expected decision: soft or hard step-up. Expected score: `50-85`.
- **Post-Login Fraud**: new beneficiary plus fast high-value transfer. Expected decision: delay or block. Expected score: `85-100`.

All accounts, balances, beneficiaries, and payments are mock data. Scenario markers are privacy-safe metadata used only to make the PoC explainable.

## Reset Demo

The **Reset Demo** button clears local frontend state, clears telemetry buffers, clears frontend backend-risk previews, resets the active scenario to genuine user, and asks the backend to delete only the current in-memory telemetry session.

## Backend Integration

Start backend from the repository root:

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Start frontend from the repository root:

```bash
cd frontend
npm run dev -- --host 0.0.0.0 --port 5173
```

For SSH remote access, use VS Code port forwarding or SSH local forwarding:

- Backend port: `8000`
- Frontend port: `5173`

## Manual Smoke Test

Use this checklist before presenting:

1. Start the backend.
2. Start the frontend.
3. Select **Genuine User**.
4. Click **Normal Login**.
5. Check dashboard risk and policy action.
6. Select **Stolen Credentials**.
7. Click **Suspicious Login Demo**.
8. Click **Flush telemetry** in the debug panel.
9. Check the risk dashboard for backend risk preview.
10. Select **Post-Login Fraud**.
11. Add a mock beneficiary.
12. Run **High-Risk Transfer Demo**.
13. Confirm delay/block or step-up style decision.
14. Click **Reset Demo**.
15. Confirm the app returns to the clean login state with genuine-user scenario selected.
