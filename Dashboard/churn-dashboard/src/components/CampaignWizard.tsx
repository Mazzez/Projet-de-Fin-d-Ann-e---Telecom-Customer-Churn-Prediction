// =====================================================================
// CampaignWizard — modal multi-étapes pour créer une campagne
//   1. Choix du type (SMS / Email / Appel / Multi-canal)
//   2. Preview ROI + message éditable
//   3. Confirmation + envoi
// =====================================================================

import { useEffect, useState } from "react";
import { Button } from "@/components/primitives/Button";
import { Icon, type IconName } from "@/components/primitives/Icon";
import { Loading } from "@/components/primitives/States";
import { useApi, useMutation } from "@/hooks/useApi";
import { useT } from "@/context/LanguageContext";
import {
  campaignTypeDescKey, campaignTypeLabelKey, campaignTypeMessageKey,
} from "@/i18n/apiLabels";
import {
  createCampaign, getCampaignTypes, previewCampaign,
} from "@/api/endpoints";
import { fmtNum } from "@/utils/format";
import type {
  Campaign, CampaignType, CampaignTypeInfo,
} from "@/api/types";

interface WizardProps {
  customerIds: string[];
  open: boolean;
  onClose: () => void;
  onSent: (campaign: Campaign) => void;
}

type Step = "type" | "preview" | "done";

export const CampaignWizard = ({ customerIds, open, onClose, onSent }: WizardProps) => {
  const t = useT();
  const typesQ = useApi((s) => getCampaignTypes(s), []);
  const [step, setStep] = useState<Step>("type");
  const [selectedType, setSelectedType] = useState<CampaignType | null>(null);
  const [message, setMessage] = useState("");

  // Preview ROI quand un type est sélectionné
  const previewQ = useApi(
    (s) =>
      selectedType && customerIds.length > 0
        ? previewCampaign({ customerIds, type: selectedType }, s)
        : Promise.resolve(null),
    [selectedType, customerIds.length],
  );

  const createMut = useMutation(
    (args: { type: CampaignType; message: string }) =>
      createCampaign({
        customerIds, type: args.type, message: args.message,
      }),
  );

  // Reset quand on rouvre
  useEffect(() => {
    if (open) {
      setStep("type");
      setSelectedType(null);
      setMessage("");
      createMut.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Quand l'utilisateur choisit un type, prendre le message par défaut
  // dans la langue active (depuis i18n, pas depuis l'API).
  useEffect(() => {
    if (selectedType && !message) {
      setMessage(t(campaignTypeMessageKey(selectedType)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedType]);

  if (!open) return null;

  const selectedTypeInfo = typesQ.data?.find((tt) => tt.code === selectedType) ?? null;

  const handleSend = async () => {
    if (!selectedType) return;
    try {
      const campaign = await createMut.mutate({ type: selectedType, message });
      setStep("done");
      onSent(campaign);
    } catch (e) {
      // L'erreur est exposée via createMut.error
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-title"
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 200, padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--bg-surface)", borderRadius: 12,
          width: "100%", maxWidth: 720, maxHeight: "90vh",
          display: "flex", flexDirection: "column",
          boxShadow: "0 24px 80px rgba(0,0,0,0.32)",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid var(--border-1)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}
        >
          <div>
            <div
              id="wizard-title"
              style={{ fontSize: 18, fontWeight: 600, color: "var(--fg-1)" }}
            >
              {t("wizard.title")}
            </div>
            <div style={{ fontSize: 12, color: "var(--fg-3)", marginTop: 4 }}>
              {t("wizard.targetedN", { n: customerIds.length })}
            </div>
          </div>
          <button
            className="icon-btn"
            type="button"
            onClick={onClose}
            aria-label={t("common.cancel")}
          >
            <Icon name="chevR" size={16} />
          </button>
        </div>

        {/* Steps */}
        <StepIndicator current={step} />

        {/* Body */}
        <div style={{ flex: 1, overflow: "auto", padding: 24 }}>
          {step === "type" && (
            typesQ.loading ? (
              <Loading />
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {(typesQ.data ?? []).map((ti) => (
                  <TypeOption
                    key={ti.code}
                    info={ti}
                    active={selectedType === ti.code}
                    onClick={() => {
                      setMessage("");
                      setSelectedType(ti.code);
                    }}
                  />
                ))}
              </div>
            )
          )}

          {step === "preview" && selectedTypeInfo && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Preview ROI */}
              {previewQ.loading || !previewQ.data ? (
                <Loading message={t("wizard.estimating")} />
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 12,
                  }}
                >
                  <PreviewStat
                    label={t("wizard.preview.customers")}
                    value={fmtNum(previewQ.data.nCustomers)}
                  />
                  <PreviewStat
                    label={t("wizard.preview.cost")}
                    value={`${fmtMoney(previewQ.data.totalCost)} €`}
                    tone="med"
                  />
                  <PreviewStat
                    label={t("wizard.preview.saved")}
                    value={`${fmtMoney(previewQ.data.estimatedRevenueSaved)} €`}
                    tone="low"
                  />
                  <PreviewStat
                    label={t("wizard.preview.roi")}
                    value={`${previewQ.data.estimatedRoi.toFixed(2).replace(".", ",")}×`}
                    tone={previewQ.data.estimatedRoi > 1 ? "low" : "high"}
                  />
                </div>
              )}
              <div
                style={{
                  padding: 12,
                  background: "var(--bg-muted)",
                  borderRadius: 8,
                  fontSize: 12,
                  color: "var(--fg-3)",
                  lineHeight: 1.5,
                }}
              >
                <Icon name="info" size={12} /> {t("wizard.roiNote")}
              </div>

              <div>
                <label
                  htmlFor="wizard-message"
                  className="stat-label"
                  style={{ marginBottom: 8, display: "block" }}
                >
                  {t("wizard.message")} ({t(campaignTypeLabelKey(selectedTypeInfo.code))})
                </label>
                <textarea
                  id="wizard-message"
                  className="input"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  style={{
                    width: "100%", resize: "vertical",
                    fontFamily: "var(--font-sans)", padding: 12,
                  }}
                />
                <div style={{ fontSize: 11, color: "var(--fg-3)", marginTop: 4 }}>
                  {t("wizard.charCount", { n: message.length })}
                </div>
              </div>

              {createMut.error && (
                <div
                  role="alert"
                  style={{
                    padding: 12, background: "var(--risk-high-bg)",
                    color: "var(--risk-high-fg)", borderRadius: 8, fontSize: 13,
                  }}
                >
                  {createMut.error.message}
                </div>
              )}
            </div>
          )}

          {step === "done" && createMut.data && (
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              <div
                style={{
                  width: 56, height: 56, margin: "0 auto",
                  borderRadius: "50%", background: "var(--risk-low-bg)",
                  color: "var(--risk-low-fg)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  marginBottom: 16,
                }}
                aria-hidden="true"
              >
                <Icon name="check" size={28} />
              </div>
              <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>
                {t("wizard.done.title", { id: createMut.data.campaignId })}
              </div>
              <div style={{ fontSize: 13, color: "var(--fg-3)" }}>
                {t("wizard.done.desc", {
                  n: createMut.data.customerIds.length,
                  cost: fmtMoney(createMut.data.totalCost),
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "16px 24px",
            borderTop: "1px solid var(--border-1)",
            display: "flex", justifyContent: "space-between", alignItems: "center",
            gap: 8,
          }}
        >
          <Button variant="ghost" onClick={onClose}>
            {step === "done" ? t("common.cancel") : t("common.cancel")}
          </Button>
          <div style={{ display: "flex", gap: 8 }}>
            {step === "type" && (
              <Button
                variant="primary"
                disabled={!selectedType}
                onClick={() => setStep("preview")}
                iconRight="arrowR"
              >
                {t("wizard.next")}
              </Button>
            )}
            {step === "preview" && (
              <>
                <Button variant="secondary" onClick={() => setStep("type")}>
                  {t("common.back")}
                </Button>
                <Button
                  variant="primary"
                  icon="send"
                  onClick={handleSend}
                  disabled={createMut.loading || !message.trim()}
                >
                  {createMut.loading
                    ? t("common.sending")
                    : t("wizard.confirmSend")}
                </Button>
              </>
            )}
            {step === "done" && (
              <Button variant="primary" onClick={onClose}>
                {t("wizard.done.close")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------
// Sous-composants
// ----------------------------------------------------------------
const StepIndicator = ({ current }: { current: Step }) => {
  const t = useT();
  const steps: { key: Step; label: string }[] = [
    { key: "type", label: t("wizard.step.type") },
    { key: "preview", label: t("wizard.step.preview") },
    { key: "done", label: t("wizard.step.done") },
  ];
  const currentIdx = steps.findIndex((s) => s.key === current);
  return (
    <div
      style={{
        display: "flex",
        gap: 4,
        padding: "12px 24px",
        background: "var(--bg-subtle, var(--bg-muted))",
        fontSize: 12,
      }}
      aria-label="Étapes"
    >
      {steps.map((s, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        return (
          <div
            key={s.key}
            style={{
              flex: 1,
              padding: "6px 10px",
              borderRadius: 6,
              background: active
                ? "var(--essai-blue-700)"
                : done
                  ? "var(--essai-blue-500)"
                  : "transparent",
              color: active || done ? "#fff" : "var(--fg-3)",
              fontWeight: active ? 600 : 500,
              textAlign: "center",
              border: active ? "none" : `1px solid var(--border-1)`,
            }}
          >
            {i + 1}. {s.label}
          </div>
        );
      })}
    </div>
  );
};

interface TypeOptionProps {
  info: CampaignTypeInfo;
  active: boolean;
  onClick: () => void;
}

const TypeOption = ({ info, active, onClick }: TypeOptionProps) => {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={{
        padding: 16,
        borderRadius: 10,
        border: `2px solid ${active ? "var(--essai-blue-500)" : "var(--border-1)"}`,
        background: active ? "var(--bg-muted)" : "var(--bg-surface)",
        textAlign: "left",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        transition: "border-color 120ms, background 120ms",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Icon name={info.channelIcon as IconName} size={18} />
        <span style={{ fontSize: 14, fontWeight: 600, color: "var(--fg-1)" }}>
          {t(campaignTypeLabelKey(info.code))}
        </span>
      </div>
      <div style={{ fontSize: 12, color: "var(--fg-3)", lineHeight: 1.4 }}>
        {t(campaignTypeDescKey(info.code))}
      </div>
      <div
        style={{
          marginTop: 4,
          display: "flex",
          gap: 12,
          fontSize: 11,
        }}
      >
        <div>
          <span className="muted">{t("wizard.perCustomer")} · </span>
          <strong style={{ color: "var(--fg-1)" }}>
            {fmtMoney(info.costPerCustomer)} €
          </strong>
        </div>
        <div>
          <span className="muted">{t("wizard.lift")} · </span>
          <strong style={{ color: "var(--risk-low-fg)" }}>
            +{(info.expectedRetentionLift * 100).toFixed(0)} %
          </strong>
        </div>
      </div>
    </button>
  );
};

interface PreviewStatProps {
  label: string;
  value: string;
  tone?: "low" | "med" | "high";
}

const PreviewStat = ({ label, value, tone }: PreviewStatProps) => {
  const color =
    tone === "high" ? "var(--risk-high-fg)" :
    tone === "med" ? "var(--risk-med-fg)" :
    tone === "low" ? "var(--risk-low-fg)" :
    "var(--fg-1)";
  return (
    <div style={{ padding: 12, background: "var(--bg-muted)", borderRadius: 8 }}>
      <div className="stat-label">{label}</div>
      <div
        style={{
          fontSize: 18, fontWeight: 700, marginTop: 6,
          color, fontVariantNumeric: "tabular-nums",
        }}
      >
        {value}
      </div>
    </div>
  );
};

// Helper local pour formatter les montants (le ROI peut être < 1€)
const fmtMoney = (n: number): string => {
  if (n < 10) return n.toFixed(2).replace(".", ",");
  return fmtNum(Math.round(n));
};
