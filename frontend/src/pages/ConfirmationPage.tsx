import { Link } from "react-router-dom";
import { CircleCheck, Clock, ShieldAlert, ShieldQuestion } from "lucide-react";
import { scenarioDetails } from "../components/DemoScenarioPanel";
import ReasonCodes from "../components/ReasonCodes";
import { useTelemetry } from "../sdk/TelemetryProvider";
import type { RiskState, TransferDraft } from "../types";
import { actionTone } from "../utils/mockRisk";
import { backendRiskToRiskState, formatBackendPolicy } from "../utils/riskMapping";

type ConfirmationPageProps = {
  lastTransfer: TransferDraft | null;
  risk: RiskState;
};

const iconFor = {
  allowed: CircleCheck,
  "step-up required": ShieldQuestion,
  delayed: Clock,
  blocked: ShieldAlert,
  allow: CircleCheck,
  monitor: ShieldQuestion,
  soft_step_up: ShieldQuestion,
  hard_step_up: ShieldQuestion,
  delay: Clock,
  block: ShieldAlert,
};

function ConfirmationPage({ lastTransfer, risk }: ConfirmationPageProps) {
  const { activeScenario, latestRiskPreview, backendConnected } = useTelemetry();
  const hasBackendRisk = backendConnected && latestRiskPreview;
  const displayRisk = hasBackendRisk ? backendRiskToRiskState(latestRiskPreview) : risk;
  const status = hasBackendRisk
    ? displayRisk.policyAction
    : lastTransfer?.status ?? displayRisk.policyAction;
  const Icon = iconFor[status];
  const reasonCodes = hasBackendRisk
    ? latestRiskPreview.reasonCodes
    : lastTransfer?.reasonCodes ?? displayRisk.reasonCodes;
  const decisionText = hasBackendRisk ? formatBackendPolicy(latestRiskPreview.policyAction) : status;
  const nextAction = bankNextAction(hasBackendRisk ? latestRiskPreview.policyAction : status);

  return (
    <div className="page-stack">
      <section className={`confirmation ${actionTone(status)}`}>
        <Icon size={44} />
        <span className="eyebrow">Transaction Status</span>
        <h2>{decisionText}</h2>
        <p>
          {lastTransfer
            ? `${lastTransfer.beneficiaryName} · INR ${lastTransfer.amount.toLocaleString("en-IN")} · ${lastTransfer.rail}`
            : "No transfer has been submitted in this demo session."}
        </p>
        <div className={`backend-status ${backendConnected ? "good" : "watch"}`}>
          {hasBackendRisk ? "Backend risk preview" : "Local demo risk"}
        </div>
        {hasBackendRisk && <p>{latestRiskPreview.explanation}</p>}
      </section>

      <section className="panel decision-card">
        <div className="panel-heading">
          <span className="eyebrow">Judge-Friendly Decision</span>
          <h2>Decision: {decisionText}</h2>
        </div>
        <div className="status-stack">
          <span>Scenario: {scenarioDetails[activeScenario].title}</span>
          <span>Why: {hasBackendRisk ? latestRiskPreview.explanation : scenarioDetails[activeScenario].explanation}</span>
          <span>Bank next step: {nextAction}</span>
        </div>
      </section>

      <ReasonCodes codes={reasonCodes} />

      <div className="button-row">
        <Link className="primary-button" to="/risk">
          View Risk Dashboard
        </Link>
        <Link className="secondary-button" to="/transfer">
          Back to Transfer
        </Link>
      </div>
    </div>
  );
}

function bankNextAction(action: string) {
  if (action === "allow" || action === "allowed") return "Proceed silently";
  if (action === "monitor" || action === "soft_step_up" || action === "step-up required") {
    return "Ask for OTP/device confirmation";
  }
  if (action === "hard_step_up") return "Require stronger verification";
  if (action === "delay" || action === "delayed") return "Apply cooling period / fraud monitoring";
  if (action === "block" || action === "blocked") return "Block action and escalate";
  return "Monitor and request additional verification";
}

export default ConfirmationPage;
