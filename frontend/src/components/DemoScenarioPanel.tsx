import { useState } from "react";
import { RotateCcw, ShieldCheck, ShieldQuestion, Siren } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTelemetry } from "../sdk/TelemetryProvider";
import type { DemoScenario, DemoScenarioMeta, RiskState } from "../types";
import {
  baselineRisk,
  setHighRiskTransferRisk,
  setSuspiciousLoginRisk,
} from "../utils/mockRisk";

type DemoScenarioPanelProps = {
  onResetDemo?: () => void;
  setRisk?: (risk: RiskState) => void;
  compact?: boolean;
};

export const scenarioDetails: Record<DemoScenario, DemoScenarioMeta> = {
  genuine_user: {
    id: "genuine_user",
    title: "Genuine User",
    label: "Natural login and normal navigation",
    expectedDecision: "Allow",
    expectedScoreRange: "0-25",
    explanation: "This scenario simulates a genuine customer with normal behavior.",
  },
  stolen_credentials: {
    id: "stolen_credentials",
    title: "Stolen Credentials",
    label: "Password paste + suspicious context",
    expectedDecision: "Soft step-up / Hard step-up",
    expectedScoreRange: "50-85",
    explanation:
      "This scenario simulates an attacker who has valid credentials but behaves abnormally.",
  },
  post_login_fraud: {
    id: "post_login_fraud",
    title: "Post-Login Fraud",
    label: "New beneficiary + fast high-value transfer",
    expectedDecision: "Delay / Block",
    expectedScoreRange: "85-100",
    explanation:
      "This scenario simulates an attacker adding a new beneficiary and trying a fast high-value transfer.",
  },
};

const icons = {
  genuine_user: ShieldCheck,
  stolen_credentials: ShieldQuestion,
  post_login_fraud: Siren,
};

function riskForScenario(scenario: DemoScenario) {
  if (scenario === "genuine_user") return baselineRisk();
  if (scenario === "stolen_credentials") return setSuspiciousLoginRisk();
  return setHighRiskTransferRisk(setSuspiciousLoginRisk());
}

function DemoScenarioPanel({ onResetDemo, setRisk, compact = false }: DemoScenarioPanelProps) {
  const navigate = useNavigate();
  const { activeScenario, resetTelemetrySession, setActiveScenario } = useTelemetry();
  const [resetMessage, setResetMessage] = useState(() => {
    const message = sessionStorage.getItem("webshield-ato-reset-message") ?? "";
    sessionStorage.removeItem("webshield-ato-reset-message");
    return message;
  });
  const activeDetails = scenarioDetails[activeScenario];

  const selectScenario = (scenario: DemoScenario) => {
    setActiveScenario(scenario);
    setRisk?.(riskForScenario(scenario));
  };

  const resetDemo = async () => {
    await resetTelemetrySession();
    sessionStorage.setItem("webshield-ato-reset-message", "Demo reset complete");
    setResetMessage("Demo reset complete");
    setRisk?.(baselineRisk());
    onResetDemo?.();
    navigate("/", { replace: true });
    window.setTimeout(() => setResetMessage(""), 2500);
  };

  return (
    <section className={`scenario-panel ${compact ? "compact" : ""}`}>
      <div className="panel-heading">
        <span className="eyebrow">Demo Scenario</span>
        <h2>{activeDetails.title}</h2>
      </div>
      <p>{activeDetails.explanation}</p>

      <div className="scenario-options">
        {(Object.keys(scenarioDetails) as DemoScenario[]).map((scenario) => {
          const details = scenarioDetails[scenario];
          const Icon = icons[scenario];
          return (
            <button
              className={activeScenario === scenario ? "active" : ""}
              key={scenario}
              type="button"
              onClick={() => selectScenario(scenario)}
            >
              <Icon size={18} />
              <span>
                <strong>{details.title}</strong>
                <small>{details.label}</small>
              </span>
            </button>
          );
        })}
      </div>

      <div className="scenario-expectation">
        <span>Expected decision: {activeDetails.expectedDecision}</span>
        <span>Expected score: {activeDetails.expectedScoreRange}</span>
      </div>

      <button className="reset-demo-button" type="button" onClick={() => void resetDemo()}>
        <RotateCcw size={16} />
        Reset Demo
      </button>
      {resetMessage && <p className="reset-message">{resetMessage}</p>}
    </section>
  );
}

export default DemoScenarioPanel;
