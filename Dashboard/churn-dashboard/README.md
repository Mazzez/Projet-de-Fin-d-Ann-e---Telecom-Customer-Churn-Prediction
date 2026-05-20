# ESSAI Churn Dashboard

Tableau de bord interactif de prédiction du churn télécom.
**Stack** : Vite + React 18 + TypeScript + Recharts.

## Lancer en local

```bash
npm install
npm run dev    # serveur de développement sur http://localhost:5173
npm run build  # build de production dans dist/
npm run preview
```

## Structure

```
src/
├── main.tsx              # entrée Vite
├── App.tsx               # routing par état + thème + toast
├── data/
│   ├── types.ts          # types TypeScript (Customer, KPIs, ModelMetrics, …)
│   └── mock.ts           # 60 clients fictifs + KPI cohérents
├── utils/
│   └── format.ts         # fmtNum, fmtPct, fmtScore, scoreTone
├── styles/
│   ├── colors_and_type.css
│   └── app.css
├── components/
│   ├── primitives/       # Icon, Button, Card, Badge, KPICard, ScoreBadge, RiskBand
│   ├── layout/           # Sidebar, Topbar, AppShell
│   └── charts/           # LineChart, BarChartH, Histogram, Sparkline,
│                         # Gauge, Heatmap, Funnel, Curve  (Recharts + custom SVG)
└── pages/                # PageOverview, PageAtRisk, PageProfile,
                          # PageCohort, PageInsights
```

## Pages

1. **Vue d'ensemble** — 4 KPI, courbe trend churn, distribution des risques, top zones, alertes.
2. **Clients à risque** — tableau filtrable (score, ancienneté, zone, ID), sélection multiple → campagne.
3. **Profil client** — gauge, facteurs SHAP locaux, historique d'usage, actions recommandées.
4. **Cohortes** — heatmap × ancienneté, barplots, funnel rétention, comparaison segments.
5. **Insights modèle** — 6 métriques, top 15 features, matrice de confusion, ROC, PR.

## Notes

- Les graphiques utilisent **Recharts** (`<LineChart>`, `<BarChart>`, etc.) pour les types standards (line, sparkline, ROC/PR). Les visualisations spécifiques (Gauge circulaire, Heatmap, Funnel) sont en SVG inline.
- Le thème clair/sombre est géré par l'attribut `data-theme` sur `<html>` ; l'état persiste pendant la session.
- Les données sont mockées (60 clients). Pour brancher sur une API réelle, remplacer `src/data/mock.ts` par un fetch.
