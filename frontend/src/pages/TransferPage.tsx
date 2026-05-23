import { FormEvent, useMemo, useState } from "react";
import { Send, TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTelemetry } from "../sdk/TelemetryProvider";
import type { Beneficiary, RiskState, TransferDraft } from "../types";
import { setHighRiskTransferRisk, setNormalTransferRisk } from "../utils/mockRisk";

type TransferPageProps = {
  beneficiaries: Beneficiary[];
  setBeneficiaries: (beneficiaries: Beneficiary[]) => void;
  risk: RiskState;
  setRisk: (risk: RiskState) => void;
  setLastTransfer: (transfer: TransferDraft) => void;
};

const rails = ["IMPS", "NEFT", "RTGS", "UPI"] as const;

const getAmountBucket = (amount: number) => {
  if (amount >= 200000) return "high";
  if (amount >= 50000) return "medium";
  return "low";
};

function TransferPage({
  beneficiaries,
  setBeneficiaries,
  risk,
  setRisk,
  setLastTransfer,
}: TransferPageProps) {
  const navigate = useNavigate();
  const { activeScenario, addCustomEvent, setActiveScenario } = useTelemetry();
  const [beneficiaryId, setBeneficiaryId] = useState(beneficiaries[0]?.id ?? "");
  const [amount, setAmount] = useState("12500");
  const [rail, setRail] = useState<(typeof rails)[number]>("IMPS");

  const selectedBeneficiary = useMemo(
    () => beneficiaries.find((beneficiary) => beneficiary.id === beneficiaryId),
    [beneficiaries, beneficiaryId],
  );

  const submitTransfer = (mode: "normal" | "high-risk") => {
    let beneficiary = selectedBeneficiary;
    let transferAmount = Number(amount) || 0;
    let nextRisk = risk;

    if (mode === "high-risk") {
      setActiveScenario("post_login_fraud");
      beneficiary =
        beneficiaries.find((item) => item.isNew) ??
        {
          id: `ben-risk-${Date.now()}`,
          nickname: "New Urgent Payee",
          bankName: "Rapid Settlement Bank",
          maskedAccountNumber: "****9088",
          ifscCode: "RSBK0009088",
          isNew: true,
        };

      if (!beneficiaries.some((item) => item.id === beneficiary?.id)) {
        setBeneficiaries([beneficiary, ...beneficiaries]);
      }
      addCustomEvent("beneficiary_added", {
        scenario: "post_login_fraud",
        is_new: true,
        stored_identifier_type: "masked",
        new_beneficiary_simulated: true,
      });

      transferAmount = Math.max(transferAmount, 275000);
      nextRisk = setHighRiskTransferRisk(risk);
    } else {
      nextRisk = setNormalTransferRisk(risk);
    }

    addCustomEvent("transfer_attempt", {
      rail,
      high_risk_demo: mode === "high-risk",
      scenario: mode === "high-risk" ? "post_login_fraud" : activeScenario,
      amount_bucket: getAmountBucket(transferAmount),
      beneficiary_is_new: Boolean(beneficiary?.isNew),
      new_beneficiary_simulated: mode === "high-risk",
      high_amount_simulated: mode === "high-risk",
      fast_login_to_transfer_simulated: mode === "high-risk",
    });

    const transfer: TransferDraft = {
      beneficiaryName: beneficiary?.nickname ?? "Demo Beneficiary",
      amount: transferAmount,
      rail,
      status: nextRisk.policyAction,
      reasonCodes: nextRisk.reasonCodes,
    };

    setRisk(nextRisk);
    setLastTransfer(transfer);
    addCustomEvent("transfer_submitted", {
      rail,
      high_risk_demo: mode === "high-risk",
      scenario: mode === "high-risk" ? "post_login_fraud" : activeScenario,
      amount_bucket: getAmountBucket(transferAmount),
      beneficiary_is_new: Boolean(beneficiary?.isNew),
      policy_action: nextRisk.policyAction,
      new_beneficiary_simulated: mode === "high-risk",
      high_amount_simulated: mode === "high-risk",
      fast_login_to_transfer_simulated: mode === "high-risk",
    });
    addCustomEvent("policy_action_displayed", {
      policy_action: nextRisk.policyAction,
      final_risk_score: nextRisk.finalRiskScore,
    });
    navigate("/confirmation");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitTransfer("normal");
  };

  return (
    <div className="page-stack">
      <section className="section-heading">
        <span className="eyebrow">Payments</span>
        <h2>Transfer Money</h2>
      </section>

      <section className="panel risk-factors">
        <div className="panel-heading">
          <span className="eyebrow">Payment Risk Factors</span>
          <h2>What changes the decision</h2>
        </div>
        <div className="factor-grid">
          <span>New beneficiary</span>
          <span>High amount</span>
          <span>Payment rail: {rail}</span>
          <span>Time since login</span>
          <span>Direct navigation</span>
        </div>
      </section>

      <form className="panel transfer-form" onSubmit={handleSubmit}>
        <label>
          Select beneficiary
          <select
            data-field-bucket="beneficiary"
            value={beneficiaryId}
            onChange={(event) => setBeneficiaryId(event.target.value)}
          >
            {beneficiaries.map((beneficiary) => (
              <option key={beneficiary.id} value={beneficiary.id}>
                {beneficiary.nickname} ({beneficiary.maskedAccountNumber})
              </option>
            ))}
          </select>
        </label>

        <label>
          Amount
          <input
            data-field-bucket="amount"
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="12500"
          />
        </label>

        <label>
          Payment rail
          <select value={rail} onChange={(event) => setRail(event.target.value as typeof rail)}>
            {rails.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <div className="button-row">
          <button className="primary-button" type="submit">
            <Send size={18} />
            Normal Transfer Demo
          </button>
          <button
            className="danger-button"
            type="button"
            onClick={() => submitTransfer("high-risk")}
          >
            <TriangleAlert size={18} />
            High-Risk Transfer Demo: Fast High-Value Payment
          </button>
        </div>
      </form>
    </div>
  );
}

export default TransferPage;
