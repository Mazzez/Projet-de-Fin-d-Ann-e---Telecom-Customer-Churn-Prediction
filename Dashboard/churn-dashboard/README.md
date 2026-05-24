# ESSAI Churn Dashboard

Tableau de bord interactif de prédiction du churn télécom, branché sur l'API FastAPI du dossier `backend/`.

**Stack** : Vite 5 + React 18 + TypeScript strict + React Router 6 + Recharts 2 + Vitest.

## Prérequis

Le backend doit tourner avant de lancer le frontend :

```bash
cd ../../backend
python -m app.build_cache       # une seule fois
uvicorn app.main:app --port 8000
```

## Lancer en local

```bash
npm install
npm run dev       # http://localhost:5173 (proxy vers le backend sur :8000)
npm run build     # build de production dans dist/
npm run preview   # servir le build pour tester
npm test          # suite Vitest (utils, hooks)
npm run lint      # tsc --noEmit
```

L'URL du backend est paramétrée par `VITE_API_BASE` (défaut `http://localhost:8000`). Pour pointer vers une autre instance :

```bash
VITE_API_BASE=https://api.exemple.com npm run dev
```

## Structure

```
src/
├── main.tsx                # entrée Vite
├── App.tsx                 # BrowserRouter + thème + toast système
├── vite-env.d.ts           # types ImportMeta + vitest
├── api/
│   ├── client.ts           # fetch wrapper + ApiError typée
│   ├── endpoints.ts        # endpoints typés (getKpis, listCustomers, …)
│   └── types.ts            # interfaces miroir des schemas Pydantic
├── hooks/
│   ├── useApi.ts           # useApi (loading/error/refetch) + useMutation
│   └── useDebounce.ts
├── utils/
│   ├── format.ts           # fmtNum, fmtPct, fmtScore, scoreTone
│   └── csv.ts              # exportCsv (séparateur ; + BOM Excel-FR)
├── styles/
│   ├── colors_and_type.css
│   └── app.css
├── components/
│   ├── primitives/         # Icon, Button, Card, Badge, KPICard, RiskBand,
│   │                       # ScoreBadge, States (Loading/Error/Empty)
│   ├── layout/             # Sidebar, Topbar (avec ⌘K), AppShell (skip-link a11y)
│   └── charts/             # LineChart, BarChartH, Histogram, Sparkline,
│                           # Gauge, Heatmap, Funnel, Curve
├── pages/                  # 5 pages, toutes API-driven
├── test/
│   └── setup.ts
└── *.test.ts               # Vitest tests colocalisés
```

## Routes

| Path                    | Composant       | Description                                 |
|-------------------------|-----------------|---------------------------------------------|
| `/`                     | PageOverview    | KPIs, trend, distribution, alertes          |
| `/at-risk?…`            | PageAtRisk      | Liste filtrable (filtres → URL params)      |
| `/customers/:id`        | PageProfile     | Détail client + SHAP local + actions        |
| `/cohorts`              | PageCohort      | Heatmap, segments, funnel                   |
| `/insights`             | PageInsights    | Métriques modèle + courbes ROC/PR réelles   |

Les filtres de la page `/at-risk` sont sérialisés dans l'URL → les liens sont partageables, F5 conserve l'état, le bouton retour du navigateur fonctionne.

## Choix d'architecture

### Data fetching maison plutôt que React Query
Un hook `useApi` à 30 lignes (`loading/error/refetch + abort`) suffit pour les besoins du dashboard. Si l'app grossit (mutations optimistes, cache global, suspense), migrer vers `@tanstack/react-query` n'est qu'un changement de hook par appel.

### Toast singleton
La fonction `toast()` exportée depuis `App.tsx` permet d'appeler `toast("…")` depuis n'importe quel composant sans contexte React. Le composant `<Toaster />` enregistre un handler global et nettoie le `setTimeout` au démontage.

### Filtres URL-driven
Pour les filtres complexes (page `/at-risk`), `useSearchParams` de React Router est la source de vérité. On évite la duplication state + URL et on gagne le partage de lien gratuitement.

### Accessibilité de base
- Skip-link visible au focus
- Focus sur le `h1` après changement de route
- `aria-label` sur tous les `icon-btn`
- `aria-live="polite"` sur les états de chargement
- `aria-valuetext` sur les inputs range
- Labels HTML associés à tous les inputs/selects
- `role="alert"` sur les ErrorState

## Notes

- Les composants `charts/` utilisent **Recharts** pour les types standards et du **SVG inline** pour Gauge/Heatmap/Funnel.
- Le thème clair/sombre persiste via `localStorage`.
- Tous les chiffres affichés sont calculés côté backend depuis le vrai modèle de production — aucune donnée mockée.
