import { FormEvent, useState } from "react";
import { BadgeCheck, Info, Plus } from "lucide-react";
import { useTelemetry } from "../sdk/TelemetryProvider";
import type { Beneficiary } from "../types";

type BeneficiaryPageProps = {
  beneficiaries: Beneficiary[];
  setBeneficiaries: (beneficiaries: Beneficiary[]) => void;
};

const toMaskedAccount = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(-4);
  if (digits.length === 0) return "****0000";
  return `****${digits.padStart(4, "0")}`;
};

function BeneficiaryPage({ beneficiaries, setBeneficiaries }: BeneficiaryPageProps) {
  const { activeScenario, addCustomEvent } = useTelemetry();
  const [nickname, setNickname] = useState("");
  const [bankName, setBankName] = useState("");
  const [maskedAccountNumber, setMaskedAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");

  const addBeneficiary = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    addCustomEvent("beneficiary_add_attempt", {
      masked_identifier_supplied: maskedAccountNumber.trim().length > 0,
      ifsc_supplied: ifscCode.trim().length > 0,
      scenario: activeScenario,
    });
    const beneficiary: Beneficiary = {
      id: `ben-${Date.now()}`,
      nickname: nickname || "New Demo Payee",
      bankName: bankName || "Demo Bank",
      maskedAccountNumber: toMaskedAccount(maskedAccountNumber),
      ifscCode: (ifscCode || "DEMO0001234").toUpperCase(),
      isNew: true,
    };
    setBeneficiaries([beneficiary, ...beneficiaries]);
    setNickname("");
    setBankName("");
    setMaskedAccountNumber("");
    setIfscCode("");
    addCustomEvent("beneficiary_added", {
      is_new: true,
      stored_identifier_type: "masked",
      scenario: activeScenario,
      new_beneficiary_simulated: activeScenario === "post_login_fraud",
    });
  };

  return (
    <div className="page-stack">
      <section className="section-heading">
        <span className="eyebrow">Beneficiary Management</span>
        <h2>Saved Payees</h2>
      </section>

      <section className="info-panel">
        <Info size={20} />
        <p>
          Adding a new beneficiary is a sensitive action. The system raises risk if
          this happens unusually fast or from a suspicious session.
        </p>
      </section>

      <section className="grid two align-start">
        <div className="panel">
          <div className="beneficiary-list">
            {beneficiaries.map((beneficiary) => (
              <article className="beneficiary-item" key={beneficiary.id}>
                <div>
                  <strong>{beneficiary.nickname}</strong>
                  <span>
                    {beneficiary.bankName} · {beneficiary.maskedAccountNumber}
                  </span>
                  <small>{beneficiary.ifscCode}</small>
                </div>
                {beneficiary.isNew && <span className="new-badge">new</span>}
              </article>
            ))}
          </div>
        </div>

        <form className="panel form-panel" onSubmit={addBeneficiary}>
          <div className="panel-heading">
            <span className="eyebrow">Add Payee</span>
            <h2>New Beneficiary</h2>
          </div>

          <label>
            Beneficiary nickname
            <input
              data-field-bucket="beneficiary"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
            />
          </label>
          <label>
            Bank name
            <input
              data-field-bucket="beneficiary"
              value={bankName}
              onChange={(event) => setBankName(event.target.value)}
            />
          </label>
          <label>
            Masked account number only
            <input
              data-field-bucket="beneficiary"
              value={maskedAccountNumber}
              onChange={(event) => setMaskedAccountNumber(event.target.value)}
              placeholder="****1234"
            />
          </label>
          <label>
            IFSC-like code
            <input
              data-field-bucket="ifsc"
              value={ifscCode}
              onChange={(event) => setIfscCode(event.target.value)}
            />
          </label>

          <button className="primary-button" type="submit">
            <Plus size={18} />
            Add Beneficiary
          </button>
          <div className="safe-note">
            <BadgeCheck size={18} />
            Only masked or mock account identifiers are kept for this demo.
          </div>
        </form>
      </section>
    </div>
  );
}

export default BeneficiaryPage;
