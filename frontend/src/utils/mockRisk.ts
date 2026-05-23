import type { PolicyAction, RiskState, TimelineEvent } from "../types";

const now = () =>
  new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

const event = (
  label: string,
  detail: string,
  tone: TimelineEvent["tone"] = "neutral",
): TimelineEvent => ({
  time: now(),
  label,
  detail,
  tone,
});

export const baselineRisk = (): RiskState => ({
  finalRiskScore: 12,
  behaviorScore: 10,
  botScore: 8,
  contextScore: 15,
  navigationScore: 10,
  paymentScore: 0,
  policyAction: "allowed",
  reasonCodes: ["SESSION_INITIALIZED", "NO_PAYMENT_ACTIVITY"],
  timelineEvents: [event("Session started", "Ready for genuine-user demo login.", "neutral")],
});

export const setNormalLoginRisk = (): RiskState => ({
  finalRiskScore: 18,
  behaviorScore: 14,
  botScore: 8,
  contextScore: 20,
  navigationScore: 16,
  paymentScore: 0,
  policyAction: "allowed",
  reasonCodes: ["KNOWN_DEVICE", "NORMAL_LOGIN_VELOCITY", "LOW_BOT_SIGNAL"],
  timelineEvents: [
    event("Login attempted", "Known browser, expected geography, natural typing cadence.", "good"),
    event("Login successful", "Customer reaches account dashboard normally.", "good"),
    event("Policy decision", "Session allowed with continuous monitoring.", "good"),
  ],
});

export const setSuspiciousLoginRisk = (): RiskState => ({
  finalRiskScore: 63,
  behaviorScore: 52,
  botScore: 58,
  contextScore: 74,
  navigationScore: 46,
  paymentScore: 0,
  policyAction: "step-up required",
  reasonCodes: [
    "NEW_DEVICE_CONTEXT",
    "UNUSUAL_LOGIN_TIME",
    "FAST_FIELD_COMPLETION",
    "ELEVATED_BOT_SIGNAL",
  ],
  timelineEvents: [
    event("Login attempted", "Valid credentials are supplied in the demo.", "watch"),
    event("Suspicious login context detected", "New context and unusually fast form completion detected.", "watch"),
    event("Login successful", "Credentials work, but the session remains under elevated monitoring.", "watch"),
    event("Policy decision", "Step-up would be requested before sensitive actions.", "watch"),
  ],
});

export const setNormalTransferRisk = (previous: RiskState): RiskState => ({
  finalRiskScore: 24,
  behaviorScore: Math.max(14, previous.behaviorScore - 8),
  botScore: Math.max(8, previous.botScore - 10),
  contextScore: Math.max(18, previous.contextScore - 14),
  navigationScore: 22,
  paymentScore: 28,
  policyAction: "allowed",
  reasonCodes: ["KNOWN_BENEFICIARY", "TYPICAL_AMOUNT", "EXPECTED_NAVIGATION_PATH"],
  timelineEvents: [
    ...previous.timelineEvents,
    event("Transfer initiated", "Existing beneficiary and typical amount pattern.", "good"),
    event("Policy decision", "Transfer allowed in demo policy.", "good"),
  ],
});

export const setHighRiskTransferRisk = (previous: RiskState): RiskState => ({
  finalRiskScore: 91,
  behaviorScore: Math.max(previous.behaviorScore, 79),
  botScore: Math.max(previous.botScore, 84),
  contextScore: Math.max(previous.contextScore, 82),
  navigationScore: 94,
  paymentScore: 96,
  policyAction: "blocked",
  reasonCodes: [
    "NEW_BENEFICIARY",
    "HIGH_AMOUNT",
    "FAST_LOGIN_TO_TRANSFER",
    "DIRECT_NAVIGATION_TO_PAYMENT",
    "SCRIPT_LIKE_INTERACTION_PATTERN",
  ],
  timelineEvents: [
    ...previous.timelineEvents,
    event("New beneficiary added", "A fresh payee appears in the session.", "danger"),
    event("Transfer initiated", "Payment flow starts shortly after login.", "danger"),
    event("High-risk transfer submitted", "New beneficiary, high amount, and rapid flow combined.", "danger"),
    event("Policy decision", "Transfer blocked by adaptive demo policy.", "danger"),
  ],
});

export const actionTone = (action: PolicyAction) => {
  if (action === "allowed" || action === "allow") return "good";
  if (
    action === "step-up required" ||
    action === "delayed" ||
    action === "monitor" ||
    action === "soft_step_up" ||
    action === "hard_step_up" ||
    action === "delay"
  ) {
    return "watch";
  }
  return "danger";
};
