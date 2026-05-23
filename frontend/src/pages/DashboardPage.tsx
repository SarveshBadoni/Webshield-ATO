import { Banknote, Gauge, Send, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { scenarioDetails } from "../components/DemoScenarioPanel";
import RiskScoreCard from "../components/RiskScoreCard";
import { useTelemetry } from "../sdk/TelemetryProvider";
import type { Beneficiary, RiskState, SessionState, TransferDraft } from "../types";
import { actionTone } from "../utils/mockRisk";
import { backendRiskToRiskState, formatBackendPolicy } from "../utils/riskMapping";

type DashboardPageProps = {
  risk: RiskState;
  session: SessionState | null;
  beneficiaries: Beneficiary[];
  lastTransfer: TransferDraft | null;
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function DashboardPage({ risk, session, beneficiaries, lastTransfer }: DashboardPageProps) {
  const { activeScenario, latestRiskPreview, backendConnected } = useTelemetry();
  const hasBackendRisk = backendConnected && latestRiskPreview;
  const displayRisk = hasBackendRisk ? backendRiskToRiskState(latestRiskPreview) : risk;
  const policyLabel = hasBackendRisk
    ? formatBackendPolicy(latestRiskPreview.policyAction)
    : displayRisk.policyAction;

  return (
    <div className="page-stack">
      <section className="hero-band">
        <div>
          <span className="eyebrow">Welcome back</span>
          <h2>{session?.holderName ?? "Demo Customer"}</h2>
          <p>
            WebShield-ATO keeps evaluating the session after login, especially
            around beneficiaries and payments.
          </p>
        </div>
        <div className="balance-tile">
          <span>Available Balance</span>
          <strong>{currency.format(session?.accountBalance ?? 0)}</strong>
        </div>
      </section>

      <section className="grid three">
        <Link className="action-card" to="/beneficiaries">
          <UserPlus size={24} />
          <span>Add Beneficiary</span>
        </Link>
        <Link className="action-card" to="/transfer">
          <Send size={24} />
          <span>Transfer Money</span>
        </Link>
        <Link className="action-card" to="/risk">
          <Gauge size={24} />
          <span>View Risk Dashboard</span>
        </Link>
      </section>

      <section className="grid two">
        <RiskScoreCard
          risk={displayRisk}
          sourceLabel={hasBackendRisk ? "backend risk preview" : "local demo risk"}
          policyLabel={policyLabel}
        />
        <div className="panel policy-panel">
          <div className="panel-heading">
            <span className="eyebrow">Adaptive Policy</span>
            <h2>Current Action</h2>
          </div>
          <div className="button-row">
            <div className={`policy-display ${actionTone(displayRisk.policyAction)}`}>
              {policyLabel}
            </div>
            <div className={`backend-status ${backendConnected ? "good" : "watch"}`}>
              {backendConnected ? "Backend connected" : "Backend offline / local demo mode"}
            </div>
          </div>
          <p>
            The demo policy changes as login context, navigation pattern,
            beneficiary recency, and payment amount become riskier.
          </p>
        </div>
      </section>

      <section className="grid two">
        <div className="panel">
          <div className="panel-heading">
            <span className="eyebrow">Continuous Authentication Active</span>
            <h2>{scenarioDetails[activeScenario].title}</h2>
          </div>
          <div className="status-stack">
            <span>Risk score: {displayRisk.finalRiskScore}/100</span>
            <span>Policy action: {policyLabel}</span>
            <span>Scenario: {scenarioDetails[activeScenario].label}</span>
            <span>{backendConnected ? "Backend connected" : "Backend offline / local demo mode"}</span>
          </div>
        </div>
        <div className="panel">
          <div className="panel-heading">
            <span className="eyebrow">Why It Matters</span>
            <h2>Risk continues after login</h2>
          </div>
          <p>
            Risk is updated after login; WebShield-ATO does not stop at password
            verification. Beneficiary changes, navigation speed, and payment context
            can change the decision.
          </p>
        </div>
      </section>

      <section className="grid two">
        <div className="panel">
          <div className="panel-heading">
            <span className="eyebrow">Portfolio</span>
            <h2>Beneficiaries</h2>
          </div>
          <div className="stat-line">
            <Banknote size={20} />
            <span>{beneficiaries.length} saved beneficiaries</span>
          </div>
        </div>
        <div className="panel">
          <div className="panel-heading">
            <span className="eyebrow">Recent Transfer</span>
            <h2>{lastTransfer ? lastTransfer.beneficiaryName : "No transfer yet"}</h2>
          </div>
          <p>
            {lastTransfer
              ? `${currency.format(lastTransfer.amount)} via ${lastTransfer.rail}`
              : "Run a normal or high-risk transfer demo to populate this card."}
          </p>
        </div>
      </section>
    </div>
  );
}

export default DashboardPage;
