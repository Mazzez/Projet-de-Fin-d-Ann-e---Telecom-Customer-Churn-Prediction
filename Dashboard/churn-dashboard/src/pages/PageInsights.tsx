import { MOCK } from "@/data/mock";
import { fmtNum, fmtScore } from "@/utils/format";
import { Card } from "@/components/primitives/Card";
import { Button } from "@/components/primitives/Button";
import { Icon } from "@/components/primitives/Icon";
import { BarChartH } from "@/components/charts/BarChartH";
import { Curve } from "@/components/charts/Curve";

export const PageInsights = () => {
  const m = MOCK.MODEL_METRICS;
  const cm = m.confusionMatrix;
  const total = cm.tp + cm.fp + cm.fn + cm.tn;

  const metrics: Array<[string, number]> = [
    ["ROC-AUC", m.rocAuc],
    ["F1", m.f1],
    ["Precision", m.precision],
    ["Recall", m.recall],
    ["Brier", m.brier],
    ["Accuracy", m.accuracy],
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Insights modèle</h1>
          <div className="page-sub">
            Stacking 5 bases · LightGBM + XGBoost + GBM + RF + CatBoost ·
            meta-LR (C=10) · 40 features SHAP · seuil {fmtScore(m.optimalThreshold)}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary">Voir le rapport complet</Button>
          <Button variant="primary" icon="refresh">
            Réentraîner
          </Button>
        </div>
      </div>

      <div
        className="grid-3 mb-4"
        style={{ gridTemplateColumns: "repeat(6,1fr)" }}
      >
        {metrics.map(([l, v]) => (
          <div className="kpi-card" key={l}>
            <div className="kpi-label">{l}</div>
            <div
              className="kpi-value"
              style={{ fontSize: 26, marginTop: 8 }}
            >
              {v.toFixed(3).replace(".", ",")}
            </div>
          </div>
        ))}
      </div>

      <div
        className="grid-2 mb-4"
        style={{ gridTemplateColumns: "1.2fr 1fr" }}
      >
        <Card
          title="Top 15 features"
          subtitle="Importance globale (gain LightGBM)"
        >
          <BarChartH
            data={MOCK.FEATURE_IMPORTANCE.map((f) => ({
              label: f.feature,
              value: f.importance,
            }))}
          />
        </Card>
        <Card
          title="Matrice de confusion"
          subtitle={`Test set · ${fmtNum(total)} clients`}
        >
          <div className="confusion">
            <div></div>
            <div
              className="confusion-head center"
              style={{ textAlign: "center" }}
            >
              Prédit churn
            </div>
            <div
              className="confusion-head center"
              style={{ textAlign: "center" }}
            >
              Prédit reste
            </div>
            <div
              className="confusion-head"
              style={{ display: "flex", alignItems: "center" }}
            >
              Réel churn
            </div>
            <div
              className="confusion-cell"
              style={{
                background: "var(--risk-low-bg)",
                color: "var(--risk-low-fg)",
              }}
            >
              <div className="lab">Vrais positifs</div>
              <div className="val">{fmtNum(cm.tp)}</div>
              <div style={{ fontSize: 11, opacity: 0.8 }}>
                {((cm.tp / total) * 100).toFixed(1).replace(".", ",")} %
              </div>
            </div>
            <div
              className="confusion-cell"
              style={{
                background: "var(--risk-high-bg)",
                color: "var(--risk-high-fg)",
              }}
            >
              <div className="lab">Faux négatifs</div>
              <div className="val">{fmtNum(cm.fn)}</div>
              <div style={{ fontSize: 11, opacity: 0.8 }}>
                {((cm.fn / total) * 100).toFixed(1).replace(".", ",")} %
              </div>
            </div>
            <div
              className="confusion-head"
              style={{ display: "flex", alignItems: "center" }}
            >
              Réel reste
            </div>
            <div
              className="confusion-cell"
              style={{
                background: "var(--risk-med-bg)",
                color: "var(--risk-med-fg)",
              }}
            >
              <div className="lab">Faux positifs</div>
              <div className="val">{fmtNum(cm.fp)}</div>
              <div style={{ fontSize: 11, opacity: 0.8 }}>
                {((cm.fp / total) * 100).toFixed(1).replace(".", ",")} %
              </div>
            </div>
            <div
              className="confusion-cell"
              style={{
                background: "var(--bg-subtle)",
                color: "var(--fg-1)",
              }}
            >
              <div className="lab">Vrais négatifs</div>
              <div className="val">{fmtNum(cm.tn)}</div>
              <div style={{ fontSize: 11, opacity: 0.8 }}>
                {((cm.tn / total) * 100).toFixed(1).replace(".", ",")} %
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid-2">
        <Card
          title="Courbe ROC"
          subtitle={`Marqueur au seuil ${fmtScore(m.optimalThreshold)}`}
        >
          <Curve
            data={MOCK.ROC_CURVE}
            xField="fpr"
            yField="tpr"
            marker={{
              x: 0.711,
              y: 0.911,
              label: `seuil ${fmtScore(m.optimalThreshold)}`,
            }}
          />
          <div
            style={{
              display: "flex",
              gap: 24,
              fontSize: 11,
              color: "var(--fg-3)",
              marginTop: 8,
            }}
          >
            <span>Axe X : taux de faux positifs</span>
            <span>Axe Y : taux de vrais positifs</span>
          </div>
        </Card>
        <Card
          title="Courbe précision–rappel"
          subtitle="Point optimal F1 mis en évidence"
        >
          <Curve
            data={MOCK.PR_CURVE}
            xField="recall"
            yField="precision"
            color="var(--risk-med-600)"
            marker={{ x: 0.911, y: 0.563, label: "F1 optimal" }}
          />
          <div
            style={{
              display: "flex",
              gap: 24,
              fontSize: 11,
              color: "var(--fg-3)",
              marginTop: 8,
            }}
          >
            <span>Axe X : rappel</span>
            <span>Axe Y : précision</span>
          </div>
        </Card>
      </div>

      <div className="alert-card alert-info mt-4">
        <div className="alert-icon">
          <Icon name="info" size={18} />
        </div>
        <div className="alert-body">
          <div className="alert-title">
            Modèle réentraîné le {m.lastTrainedAt}
          </div>
          <div className="alert-desc">
            Stacking de 5 modèles de base (avec CatBoost), méta-learner régression
            logistique (C = 10). Sélection top-40 features SHAP. Seuil 0,329 pour
            maximiser le rappel (0,911). Robustesse multi-graines :
            AUC 0,6991 ± 0,0036.
          </div>
        </div>
        <button className="alert-cta">
          Voir le rapport <Icon name="arrowR" size={12} />
        </button>
      </div>
    </div>
  );
};
