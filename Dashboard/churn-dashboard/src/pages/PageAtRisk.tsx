import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { fmtNum, fmtScore } from "@/utils/format";
import { Button } from "@/components/primitives/Button";
import { ScoreBadge } from "@/components/primitives/ScoreBadge";
import { Icon } from "@/components/primitives/Icon";
import { DataState, EmptyState, Loading } from "@/components/primitives/States";
import { CampaignWizard } from "@/components/CampaignWizard";
import { useApi } from "@/hooks/useApi";
import { useDebounce } from "@/hooks/useDebounce";
import { useT } from "@/context/LanguageContext";
import { getAreas, listCustomers } from "@/api/endpoints";
import { factorLabel } from "@/i18n/apiLabels";
import { exportCsv } from "@/utils/csv";
import { toast } from "@/App";
import type { Customer, CustomerListParams, TenureGroup } from "@/api/types";
import type { TranslationKey } from "@/i18n/translations";

const TENURE_KEYS: Record<TenureGroup, TranslationKey> = {
  "0_12": "atrisk.tenureGroup.0_12",
  "12_24": "atrisk.tenureGroup.12_24",
  "24_36": "atrisk.tenureGroup.24_36",
  "36_plus": "atrisk.tenureGroup.36_plus",
};
const PAGE_SIZE = 14;

interface FilterState {
  scoreMin: number;
  tenure: string;
  area: string;
  credit: string;
  search: string;
  page: number;
}

const readFromUrl = (params: URLSearchParams): FilterState => ({
  scoreMin: parseFloat(params.get("scoreMin") ?? "0.329"),
  tenure: params.get("tenure") ?? "",
  area: params.get("area") ?? "",
  credit: params.get("credit") ?? "",
  search: params.get("q") ?? "",
  page: parseInt(params.get("page") ?? "1", 10),
});

const writeToUrl = (f: FilterState): Record<string, string> => {
  const out: Record<string, string> = {};
  if (f.scoreMin !== 0.329) out.scoreMin = f.scoreMin.toString();
  if (f.tenure) out.tenure = f.tenure;
  if (f.area) out.area = f.area;
  if (f.credit) out.credit = f.credit;
  if (f.search) out.q = f.search;
  if (f.page > 1) out.page = f.page.toString();
  return out;
};

export const PageAtRisk = () => {
  const navigate = useNavigate();
  const t = useT();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readFromUrl(params), [params]);
  const debouncedSearch = useDebounce(filters.search, 300);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardCustomerIds, setWizardCustomerIds] = useState<string[]>([]);

  const updateFilter = (patch: Partial<FilterState>) => {
    const next = { ...filters, ...patch };
    if (
      patch.scoreMin !== undefined ||
      patch.tenure !== undefined ||
      patch.area !== undefined ||
      patch.credit !== undefined ||
      patch.search !== undefined
    ) {
      next.page = 1;
    }
    setParams(writeToUrl(next), { replace: true });
  };

  const queryParams: CustomerListParams = {
    scoreMin: filters.scoreMin,
    tenureGroup: filters.tenure || undefined,
    area: filters.area || undefined,
    credit: (filters.credit as "with" | "without") || undefined,
    search: debouncedSearch || undefined,
    sortBy: "churnProbability",
    sortDir: "desc",
    limit: PAGE_SIZE,
    offset: (filters.page - 1) * PAGE_SIZE,
  };

  const customersQ = useApi(
    (signal) => listCustomers(queryParams, signal),
    [
      filters.scoreMin, filters.tenure, filters.area,
      filters.credit, debouncedSearch, filters.page,
    ],
  );
  const areasQ = useApi((s) => getAreas(s), []);

  const pageItems = customersQ.data?.items ?? [];
  const total = customersQ.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const allSelectedOnPage =
    pageItems.length > 0 && pageItems.every((c) => selected.has(c.customerId));

  const toggleAllOnPage = () => {
    const next = new Set(selected);
    if (allSelectedOnPage) {
      pageItems.forEach((c) => next.delete(c.customerId));
    } else {
      pageItems.forEach((c) => next.add(c.customerId));
    }
    setSelected(next);
  };

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const openWizard = (ids: string[]) => {
    setWizardCustomerIds(ids);
    setWizardOpen(true);
  };

  const handleExport = async () => {
    try {
      const all = await listCustomers({ ...queryParams, limit: 200, offset: 0 });
      exportCsv<Customer>(
        `clients-a-risque-${new Date().toISOString().slice(0, 10)}`,
        [
          { key: "customerId", header: t("atrisk.table.id") },
          {
            key: "churnProbability",
            header: t("atrisk.table.score"),
            format: (r) => r.churnProbability.toFixed(4).replace(".", ","),
          },
          { key: "tenureMonths", header: t("atrisk.table.tenure") },
          {
            key: "arpu",
            header: t("atrisk.table.arpu"),
            format: (r) => r.arpu.toFixed(1).replace(".", ","),
          },
          { key: "area", header: t("atrisk.table.area") },
          {
            key: "topRiskFactor",
            header: t("atrisk.table.topFactor"),
            format: (r) => factorLabel(r.topRiskFactor, t),
          },
          { key: "plan", header: t("profile.data.plan") },
          { key: "eqpdays", header: t("profile.stat.equipment") },
          {
            key: "creditCard",
            header: t("profile.data.creditCard"),
            format: (r) => (r.creditCard ? t("common.yes") : t("common.no")),
          },
        ],
        all.items,
      );
      toast(t("atrisk.exportToast", { n: all.items.length }));
    } catch (err) {
      toast(t("atrisk.exportError", { msg: (err as Error).message }));
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{t("atrisk.title")}</h1>
          <div className="page-sub">
            {customersQ.data
              ? t("atrisk.subtitle.matching", {
                  n: fmtNum(total),
                  page: filters.page,
                  totalPages,
                })
              : t("common.loading")}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" icon="download" onClick={handleExport}>
            {t("common.exportCsv")}
          </Button>
          <Button
            variant="primary"
            icon="send"
            disabled={selected.size === 0}
            onClick={() => openWizard(Array.from(selected))}
          >
            {t("atrisk.campaignBtn")}{selected.size > 0 ? ` (${selected.size})` : ""}
          </Button>
        </div>
      </div>

      <div className="filter-bar mb-4">
        <div className="input-group">
          <label htmlFor="filter-search">{t("atrisk.filter.search")}</label>
          <div className="input-with-icon">
            <Icon name="search" size={14} />
            <input
              id="filter-search"
              value={filters.search}
              onChange={(e) => updateFilter({ search: e.target.value })}
              placeholder="CUS-…"
            />
          </div>
        </div>
        <div className="input-group">
          <label htmlFor="filter-score">
            {t("atrisk.filter.scoreMin", { value: fmtScore(filters.scoreMin) })}
          </label>
          <input
            id="filter-score"
            className="input"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={filters.scoreMin}
            onChange={(e) => updateFilter({ scoreMin: parseFloat(e.target.value) })}
            aria-valuetext={t("atrisk.filter.scoreAria", { value: fmtScore(filters.scoreMin) })}
            style={{ padding: 0, height: 38 }}
          />
        </div>
        <div className="input-group">
          <label htmlFor="filter-tenure">{t("atrisk.filter.tenure")}</label>
          <select
            id="filter-tenure"
            className="input"
            value={filters.tenure}
            onChange={(e) => updateFilter({ tenure: e.target.value })}
          >
            <option value="">{t("common.all")}</option>
            {(Object.entries(TENURE_KEYS) as [TenureGroup, TranslationKey][]).map(([k, label]) => (
              <option key={k} value={k}>{t(label)}</option>
            ))}
          </select>
        </div>
        <div className="input-group">
          <label htmlFor="filter-area">{t("atrisk.filter.area")}</label>
          <select
            id="filter-area"
            className="input"
            value={filters.area}
            onChange={(e) => updateFilter({ area: e.target.value })}
          >
            <option value="">{t("common.all")}</option>
            {(areasQ.data ?? []).map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>
        <div className="input-group">
          <label htmlFor="filter-credit">{t("atrisk.filter.credit")}</label>
          <select
            id="filter-credit"
            className="input"
            value={filters.credit}
            onChange={(e) => updateFilter({ credit: e.target.value })}
          >
            <option value="">{t("common.allMasc")}</option>
            <option value="with">{t("atrisk.filter.creditWith")}</option>
            <option value="without">{t("atrisk.filter.creditWithout")}</option>
          </select>
        </div>
      </div>

      <div className="table-wrap">
        {customersQ.loading && customersQ.data === null ? (
          <Loading height={300} />
        ) : pageItems.length === 0 ? (
          <EmptyState message={t("atrisk.empty")} />
        ) : (
          <>
            <table className="table" aria-label={t("atrisk.tableLabel")}>
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input
                      type="checkbox"
                      checked={allSelectedOnPage}
                      onChange={toggleAllOnPage}
                      aria-label={t("atrisk.selectAll")}
                    />
                  </th>
                  <th>{t("atrisk.table.id")}</th>
                  <th className="center">{t("atrisk.table.score")}</th>
                  <th className="right">{t("atrisk.table.tenure")}</th>
                  <th className="right">{t("atrisk.table.arpu")}</th>
                  <th>{t("atrisk.table.topFactor")}</th>
                  <th>{t("atrisk.table.area")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((c: Customer) => (
                  <tr
                    key={c.customerId}
                    className={selected.has(c.customerId) ? "selected" : ""}
                  >
                    <td>
                      <input
                        type="checkbox"
                        checked={selected.has(c.customerId)}
                        onChange={() => toggle(c.customerId)}
                        aria-label={t("atrisk.selectOne", { id: c.customerId })}
                      />
                    </td>
                    <td className="cell-id">{c.customerId}</td>
                    <td className="center">
                      <ScoreBadge score={c.churnProbability} />
                    </td>
                    <td className="right">{t("atrisk.tenure.months", { n: c.tenureMonths })}</td>
                    <td className="right">{c.arpu.toFixed(1).replace(".", ",")} €</td>
                    <td className="cell-reason">{factorLabel(c.topRiskFactor, t)}</td>
                    <td style={{ color: "var(--fg-2)", fontSize: 12 }}>{c.area}</td>
                    <td>
                      <div className="cell-actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/customers/${c.customerId}`)}
                        >
                          {t("common.viewProfile")}
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => openWizard([c.customerId])}
                        >
                          {t("atrisk.campaign")}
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
                {t("atrisk.showing", {
                  from: (filters.page - 1) * PAGE_SIZE + 1,
                  to: Math.min(filters.page * PAGE_SIZE, total),
                  total: fmtNum(total),
                })}
              </span>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={t("atrisk.prevPage")}
                  disabled={filters.page <= 1}
                  onClick={() => updateFilter({ page: filters.page - 1 })}
                >
                  <Icon name="chevL" size={14} />
                </button>
                <span aria-live="polite" style={{ minWidth: 64, textAlign: "center" }}>
                  {filters.page} / {totalPages}
                </span>
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={t("atrisk.nextPage")}
                  disabled={filters.page >= totalPages}
                  onClick={() => updateFilter({ page: filters.page + 1 })}
                >
                  <Icon name="chevR" size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {customersQ.error && (
        <div style={{ marginTop: 16 }}>
          <DataState
            data={null}
            loading={false}
            error={customersQ.error}
            onRetry={customersQ.refetch}
          >
            {() => null}
          </DataState>
        </div>
      )}

      <CampaignWizard
        open={wizardOpen}
        customerIds={wizardCustomerIds}
        onClose={() => setWizardOpen(false)}
        onSent={(campaign) => {
          toast(t("atrisk.campaignSent", {
            id: campaign.campaignId,
            n: campaign.customerIds.length,
          }));
          setSelected(new Set());
          // Petite pause pour laisser voir l'écran "done" du wizard
          setTimeout(() => navigate(`/campaigns/${campaign.campaignId}`), 800);
        }}
      />
    </div>
  );
};
