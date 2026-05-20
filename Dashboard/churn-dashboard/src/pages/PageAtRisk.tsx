import { useState } from "react";
import { MOCK } from "@/data/mock";
import { fmtNum, fmtScore } from "@/utils/format";
import { Button } from "@/components/primitives/Button";
import { ScoreBadge } from "@/components/primitives/ScoreBadge";
import { Icon } from "@/components/primitives/Icon";
import type { TenureGroup } from "@/data/types";

interface PageAtRiskProps {
  goToProfile: (id: string) => void;
  onCampaign: (count: number) => void;
}

const TENURE_LABEL: Record<TenureGroup, string> = {
  "0_12": "0–12 mois",
  "12_24": "12–24 mois",
  "24_36": "24–36 mois",
  "36_plus": "36 mois+",
};

export const PageAtRisk = ({ goToProfile, onCampaign }: PageAtRiskProps) => {
  const [scoreMin, setScoreMin] = useState(0.329);
  const [tenure, setTenure] = useState<string>("Toutes");
  const [area, setArea] = useState<string>("Toutes");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = MOCK.CUSTOMERS.filter(
    (c) =>
      c.churnProbability >= scoreMin &&
      (tenure === "Toutes" || c.tenureGroup === tenure) &&
      (area === "Toutes" || c.area === area) &&
      (search === "" ||
        c.customerId.toLowerCase().includes(search.toLowerCase())),
  );

  const toggle = (id: string) => {
    const s = new Set(selected);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    setSelected(s);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Clients à risque</h1>
          <div className="page-sub">
            {fmtNum(filtered.length)} clients correspondent aux filtres ·{" "}
            {fmtNum(MOCK.CUSTOMERS.length)} dans l'échantillon
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" icon="download">
            Exporter CSV
          </Button>
          <Button
            variant="primary"
            icon="send"
            disabled={selected.size === 0}
            onClick={() => onCampaign(selected.size)}
          >
            Ajouter à la campagne{" "}
            {selected.size > 0 && `(${selected.size})`}
          </Button>
        </div>
      </div>

      <div className="filter-bar mb-4">
        <div className="input-group">
          <label>Recherche par ID client</label>
          <div className="input-with-icon">
            <Icon name="search" size={14} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="CUS-…"
            />
          </div>
        </div>
        <div className="input-group">
          <label>Score min ({fmtScore(scoreMin)})</label>
          <input
            className="input"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={scoreMin}
            onChange={(e) => setScoreMin(parseFloat(e.target.value))}
            style={{ padding: 0, height: 38 }}
          />
        </div>
        <div className="input-group">
          <label>Tranche d'ancienneté</label>
          <select
            className="input"
            value={tenure}
            onChange={(e) => setTenure(e.target.value)}
          >
            <option>Toutes</option>
            {(Object.entries(TENURE_LABEL) as [string, string][]).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="input-group">
          <label>Zone géographique</label>
          <select
            className="input"
            value={area}
            onChange={(e) => setArea(e.target.value)}
          >
            <option>Toutes</option>
            {MOCK.AREAS.slice(0, 12).map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </div>
        <div className="input-group">
          <label>Statut crédit</label>
          <select className="input">
            <option>Tous</option>
            <option>Avec carte</option>
            <option>Sans carte</option>
          </select>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: 40 }}>
                <input type="checkbox" />
              </th>
              <th>Customer ID</th>
              <th className="center">Score</th>
              <th className="right">Ancienneté</th>
              <th className="right">ARPU</th>
              <th>Top facteur</th>
              <th>Zone</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 14).map((c) => (
              <tr
                key={c.customerId}
                className={selected.has(c.customerId) ? "selected" : ""}
              >
                <td>
                  <input
                    type="checkbox"
                    checked={selected.has(c.customerId)}
                    onChange={() => toggle(c.customerId)}
                  />
                </td>
                <td className="cell-id">{c.customerId}</td>
                <td className="center">
                  <ScoreBadge score={c.churnProbability} />
                </td>
                <td className="right">{c.tenureMonths} mois</td>
                <td className="right">{c.arpu} €</td>
                <td className="cell-reason">{c.topRiskFactor}</td>
                <td style={{ color: "var(--fg-2)", fontSize: 12 }}>{c.area}</td>
                <td>
                  <div className="cell-actions">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => goToProfile(c.customerId)}
                    >
                      Voir le profil
                    </Button>
                    <Button variant="primary" size="sm">
                      Campagne
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div
          style={{
            padding: "12px 16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid var(--border-1)",
            fontSize: 12,
            color: "var(--fg-3)",
          }}
        >
          <span>
            Affichage 1–{Math.min(14, filtered.length)} sur{" "}
            {fmtNum(filtered.length)}
          </span>
          <div style={{ display: "flex", gap: 4 }}>
            <button className="icon-btn">
              <Icon name="chevL" size={14} />
            </button>
            <button className="icon-btn">
              <Icon name="chevR" size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
