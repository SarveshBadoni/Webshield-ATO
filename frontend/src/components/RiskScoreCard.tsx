import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { RiskState } from "../types";
import { actionTone } from "../utils/mockRisk";

type RiskScoreCardProps = {
  risk: RiskState;
  sourceLabel?: string;
  policyLabel?: string;
};

function RiskScoreCard({ risk, sourceLabel = "local demo risk", policyLabel }: RiskScoreCardProps) {
  const band = getRiskBand(risk.finalRiskScore);
  const tone = band.tone;
  const Icon = tone === "danger" ? ShieldAlert : ShieldCheck;

  return (
    <section className={`risk-card ${tone} band-${band.id}`}>
      <div className="risk-card-header">
        <div>
          <span className="eyebrow">{sourceLabel}</span>
          <h2>{risk.finalRiskScore}/100</h2>
          <p className="risk-interpretation">{band.label}: {band.interpretation}</p>
        </div>
        <Icon size={34} />
      </div>
      <div className="meter">
        <span style={{ width: `${risk.finalRiskScore}%` }} />
      </div>
      <div className="risk-footer">
        <span>Policy action</span>
        <strong>{policyLabel ?? risk.policyAction}</strong>
      </div>
      <div className="risk-bands" aria-label="Risk decision bands">
        <span>0-25 Allow</span>
        <span>25-50 Monitor</span>
        <span>50-70 Soft Step-Up</span>
        <span>70-85 Hard Step-Up</span>
        <span>85-95 Delay</span>
        <span>95-100 Block</span>
      </div>
    </section>
  );
}

function getRiskBand(score: number) {
  if (score <= 25) {
    return { id: "allow", label: "Allow", interpretation: "Proceed silently", tone: "good" };
  }
  if (score <= 50) {
    return { id: "monitor", label: "Monitor", interpretation: "Monitor or verify", tone: "watch" };
  }
  if (score <= 70) {
    return {
      id: "soft-step-up",
      label: "Soft Step-Up",
      interpretation: "Monitor or verify",
      tone: "watch",
    };
  }
  if (score <= 85) {
    return {
      id: "hard-step-up",
      label: "Hard Step-Up",
      interpretation: "Step-up or hold",
      tone: "danger",
    };
  }
  if (score <= 95) {
    return { id: "delay", label: "Delay", interpretation: "Step-up or hold", tone: "danger" };
  }
  return {
    id: "block",
    label: "Block",
    interpretation: "Delay/block and escalate",
    tone: "danger",
  };
}

export default RiskScoreCard;
