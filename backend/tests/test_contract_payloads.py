from __future__ import print_function

import os
import sys


BACKEND_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)


def main():
    try:
        from app.features.extractors import extract_features
        from app.models.telemetry import TelemetryEvent, TelemetryWindowRequest
        from app.policy.risk_rules import score_risk
    except ImportError as exc:
        print("Missing backend dependency or import path issue: {0}".format(exc))
        print("Install backend requirements first: pip install -r requirements.txt")
        return 1

    valid_events = [
        TelemetryEvent(
            id="e1",
            sessionId="contract-session-1",
            ts=1710000000000,
            eventType="keydown",
            pageId="login",
            fieldBucket="password",
            keyBucket="alpha",
            deltaTMs=42,
        ),
        TelemetryEvent(
            id="e2",
            sessionId="contract-session-1",
            ts=1710000000100,
            eventType="paste",
            pageId="login",
            fieldBucket="password",
            pasteFlag=True,
        ),
        TelemetryEvent(
            id="e3",
            sessionId="contract-session-1",
            ts=1710000000200,
            eventType="login_attempt",
            pageId="login",
            extra={
                "suspicious_demo": True,
                "new_device_simulated": True,
                "failed_attempts_simulated": 3,
            },
        ),
    ]

    request = TelemetryWindowRequest(
        sessionId="contract-session-1",
        events=valid_events,
        clientTs=1710000000300,
    )
    assert request.sessionId == "contract-session-1"
    assert len(request.events) == 3

    risky_events = valid_events + [
        TelemetryEvent(
            id="e4",
            sessionId="contract-session-1",
            ts=1710000000400,
            eventType="beneficiary_added",
            pageId="beneficiary_management",
            extra={"new_beneficiary_simulated": True},
        ),
        TelemetryEvent(
            id="e5",
            sessionId="contract-session-1",
            ts=1710000000500,
            eventType="transfer_submitted",
            pageId="transfer",
            extra={
                "high_risk_demo": True,
                "high_amount_simulated": True,
                "fast_login_to_transfer_simulated": True,
            },
        ),
    ]

    features = extract_features(risky_events)
    risk = score_risk("contract-session-1", features)
    allowed_actions = set(["allow", "monitor", "soft_step_up", "hard_step_up", "delay", "block"])

    assert risk.finalRiskScore >= 0
    assert risk.finalRiskScore <= 100
    assert risk.policyAction in allowed_actions
    assert risk.subScores.behaviorScore >= 0
    assert risk.subScores.paymentScore >= 0

    print("contract payload test ok")
    print("finalRiskScore={0}".format(risk.finalRiskScore))
    print("policyAction={0}".format(risk.policyAction))
    return 0


if __name__ == "__main__":
    sys.exit(main())
