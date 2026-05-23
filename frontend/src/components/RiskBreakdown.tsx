import type { RiskState } from "../types";

const rows = [
  ["Behavior", "behaviorScore"],
  ["Bot", "botScore"],
  ["Context", "contextScore"],
  ["Navigation", "navigationScore"],
  ["Payment", "paymentScore"],
] as const;

type RiskBreakdownProps = {
  risk: RiskState;
};

function toneFor(score: number) {
  if (score >= 75) return "danger";
  if (score >= 45) return "watch";
  return "good";
}

function RiskBreakdown({ risk }: RiskBreakdownProps) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <span className="eyebrow">Signal Breakdown</span>
        <h2>Risk Modules</h2>
      </div>
      <div className="breakdown-list">
        {rows.map(([label, key]) => {
          const score = risk[key];
          return (
            <div className="breakdown-row" key={key}>
              <div className="breakdown-copy">
                <span>{label}</span>
                <strong>{score}</strong>
              </div>
              <div className="bar">
                <span className={toneFor(score)} style={{ width: `${score}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default RiskBreakdown;
