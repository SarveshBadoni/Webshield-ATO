import type { BackendRiskResponse, PolicyAction, RiskState } from "../types";
import { actionTone } from "./mockRisk";

export function backendPolicyToLocalAction(action: string): PolicyAction {
  if (action === "allow") return "allowed";
  if (action === "monitor" || action === "soft_step_up" || action === "hard_step_up") {
    return "step-up required";
  }
  if (action === "delay") return "delayed";
  if (action === "block") return "blocked";
  return "step-up required";
}

export function formatBackendPolicy(action: string) {
  return action.replace(/_/g, " ");
}

export function backendRiskToRiskState(backendRisk: BackendRiskResponse): RiskState {
  const policyAction = backendPolicyToLocalAction(backendRisk.policyAction);
  return {
    finalRiskScore: Math.round(backendRisk.finalRiskScore),
    behaviorScore: Math.round(backendRisk.subScores.behaviorScore),
    botScore: Math.round(backendRisk.subScores.botScore),
    contextScore: Math.round(backendRisk.subScores.contextScore),
    navigationScore: Math.round(backendRisk.subScores.navigationScore),
    paymentScore: Math.round(backendRisk.subScores.paymentScore),
    policyAction,
    reasonCodes: backendRisk.reasonCodes,
    timelineEvents: [
      {
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        label: "Backend risk preview",
        detail: backendRisk.explanation,
        tone: actionTone(policyAction),
      },
    ],
  };
}
