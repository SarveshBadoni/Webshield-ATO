# Architecture

```text
Internet Banking Frontend
    ↓
Browser Telemetry SDK
    ↓
FastAPI Telemetry Receiver
    ↓
Feature Extraction
    ↓
Behavior / Bot / Context / Navigation / Payment Risk Modules
    ↓
Fusion Risk Engine
    ↓
Adaptive Policy Engine
    ↓
Risk Dashboard
```

This architecture supports continuous account-takeover risk scoring from frontend telemetry through backend feature extraction, model scoring, risk fusion, and dashboard visibility.
