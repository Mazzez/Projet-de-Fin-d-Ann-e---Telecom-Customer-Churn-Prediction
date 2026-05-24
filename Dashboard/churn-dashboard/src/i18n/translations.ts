// =====================================================================
// Dictionnaire de traductions FR / EN
// Conventions :
//   - Les chaînes techniques (ROC-AUC, F1, LightGBM…) restent en anglais
//   - Les valeurs venant de l'API (régions, statuts crédits) ne sont pas traduites
//   - Pour ajouter une langue : ajouter le code à `Language` puis remplir le champ
// =====================================================================

export type Language = "fr" | "en";

export const LANGUAGES: { code: Language; label: string }[] = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
];

type Dict = Record<Language, string>;

export const translations = {
  // ------------------------------------------------------------ Common
  "common.retry": { fr: "Réessayer", en: "Retry" },
  "common.loading": { fr: "Chargement…", en: "Loading…" },
  "common.refresh": { fr: "Rafraîchir", en: "Refresh" },
  "common.export": { fr: "Exporter", en: "Export" },
  "common.exportCsv": { fr: "Exporter CSV", en: "Export CSV" },
  "common.cancel": { fr: "Annuler", en: "Cancel" },
  "common.confirm": { fr: "Confirmer", en: "Confirm" },
  "common.save": { fr: "Enregistrer", en: "Save" },
  "common.delete": { fr: "Supprimer", en: "Delete" },
  "common.back": { fr: "Retour", en: "Back" },
  "common.viewAll": { fr: "Tout voir", en: "View all" },
  "common.viewProfile": { fr: "Voir le profil", en: "View profile" },
  "common.send": { fr: "Envoyer", en: "Send" },
  "common.sending": { fr: "Envoi…", en: "Sending…" },
  "common.errorLoading": { fr: "Erreur de chargement", en: "Loading error" },
  "common.backendUnavailable": { fr: "Backend inaccessible", en: "Backend unavailable" },
  "common.noResults": { fr: "Aucun résultat.", en: "No results." },
  "common.search": { fr: "Recherche", en: "Search" },
  "common.all": { fr: "Toutes", en: "All" },
  "common.allMasc": { fr: "Tous", en: "All" },
  "common.yes": { fr: "Oui", en: "Yes" },
  "common.no": { fr: "Non", en: "No" },
  "common.choose": { fr: "Choisir", en: "Choose" },
  "common.refreshData": { fr: "Rafraîchir les données", en: "Refresh data" },
  "common.notifications": { fr: "Notifications", en: "Notifications" },
  "common.userAccount": { fr: "Compte utilisateur", en: "User account" },

  // ----------------------------------------------------------- Sidebar
  "sidebar.overview": { fr: "Vue d'ensemble", en: "Overview" },
  "sidebar.atRisk": { fr: "Clients à risque", en: "At-risk customers" },
  "sidebar.cohorts": { fr: "Cohortes", en: "Cohorts" },
  "sidebar.insights": { fr: "Insights modèle", en: "Model insights" },
  "sidebar.account": { fr: "Compte", en: "Account" },
  "sidebar.settings": { fr: "Paramètres", en: "Settings" },
  "sidebar.notifications": { fr: "Notifications", en: "Notifications" },
  "sidebar.nav": { fr: "Navigation principale", en: "Main navigation" },
  "sidebar.atRiskCount": { fr: "{n} clients à risque", en: "{n} at-risk customers" },
  "sidebar.notifCount": { fr: "{n} notifications", en: "{n} notifications" },

  // ------------------------------------------------------------ Topbar
  "topbar.search": { fr: "Rechercher un client par ID…", en: "Search a customer by ID…" },
  "topbar.searchAria": { fr: "Recherche globale", en: "Global search" },
  "topbar.themeSwitch": {
    fr: "Activer le thème {mode}",
    en: "Switch to {mode} theme",
  },
  "topbar.score": { fr: "score", en: "score" },

  // ---------------------------------------------------------- Overview
  "overview.title": { fr: "Vue d'ensemble", en: "Overview" },
  "overview.subtitle": {
    fr: "Modèle réentraîné le {date} · stacking 5 bases (LGB + XGB + GB + RF + CatBoost) · seuil {threshold}",
    en: "Model retrained on {date} · 5-base stacking (LGB + XGB + GB + RF + CatBoost) · threshold {threshold}",
  },
  "overview.loadingMeta": {
    fr: "Chargement des métadonnées du modèle…",
    en: "Loading model metadata…",
  },
  "overview.exportToast": {
    fr: "Export en cours de génération côté backend…",
    en: "Export being generated on the backend…",
  },
  "overview.startCampaign": { fr: "Lancer une campagne", en: "Start a campaign" },
  "overview.kpi.active": { fr: "Clients actifs", en: "Active customers" },
  "overview.kpi.highRisk": { fr: "Churners haute confiance", en: "High-confidence churners" },
  "overview.kpi.rate": { fr: "Taux de churn moyen prédit", en: "Avg predicted churn rate" },
  "overview.kpi.revenue": { fr: "Revenu mensuel à risque", en: "Monthly revenue at risk" },
  "overview.delta": { fr: "vs mois dernier", en: "vs last month" },
  "overview.trend.title": { fr: "Évolution du taux de churn prédit", en: "Predicted churn rate trend" },
  "overview.trend.subtitle": { fr: "12 derniers mois", en: "Last 12 months" },
  "overview.dist.title": { fr: "Distribution des risques", en: "Risk distribution" },
  "overview.dist.subtitle": {
    fr: "{n} clients test · seuil {threshold}",
    en: "{n} test customers · threshold {threshold}",
  },
  "overview.dist.fallback": { fr: "Histogramme des scores", en: "Score histogram" },
  "overview.topAreas.title": { fr: "Top 5 zones à risque", en: "Top 5 high-risk regions" },
  "overview.topAreas.subtitle": {
    fr: "Taux de churn prédit par région",
    en: "Predicted churn rate by region",
  },
  "overview.alerts.title": { fr: "Actions urgentes", en: "Urgent actions" },
  "overview.alerts.subtitle": {
    fr: "{n} alertes nécessitent une revue",
    en: "{n} alerts need review",
  },

  // ----------------------------------------------------------- AtRisk
  "atrisk.title": { fr: "Clients à risque", en: "At-risk customers" },
  "atrisk.subtitle.matching": {
    fr: "{n} clients correspondent aux filtres · page {page} / {totalPages}",
    en: "{n} customers match filters · page {page} / {totalPages}",
  },
  "atrisk.filter.search": { fr: "Recherche par ID client", en: "Search by customer ID" },
  "atrisk.filter.scoreMin": { fr: "Score min ({value})", en: "Min score ({value})" },
  "atrisk.filter.scoreAria": {
    fr: "Score minimum {value}",
    en: "Minimum score {value}",
  },
  "atrisk.filter.tenure": { fr: "Tranche d'ancienneté", en: "Tenure range" },
  "atrisk.filter.area": { fr: "Zone géographique", en: "Geographic area" },
  "atrisk.filter.credit": { fr: "Statut crédit", en: "Credit status" },
  "atrisk.filter.creditWith": { fr: "Avec carte", en: "With card" },
  "atrisk.filter.creditWithout": { fr: "Sans carte", en: "Without card" },
  "atrisk.table.id": { fr: "Customer ID", en: "Customer ID" },
  "atrisk.table.score": { fr: "Score", en: "Score" },
  "atrisk.table.tenure": { fr: "Ancienneté", en: "Tenure" },
  "atrisk.table.arpu": { fr: "ARPU", en: "ARPU" },
  "atrisk.table.topFactor": { fr: "Top facteur", en: "Top factor" },
  "atrisk.table.area": { fr: "Zone", en: "Area" },
  "atrisk.tenure.months": { fr: "{n} mois", en: "{n} months" },
  "atrisk.tenureGroup.0_12": { fr: "0–12 mois", en: "0–12 months" },
  "atrisk.tenureGroup.12_24": { fr: "12–24 mois", en: "12–24 months" },
  "atrisk.tenureGroup.24_36": { fr: "24–36 mois", en: "24–36 months" },
  "atrisk.tenureGroup.36_plus": { fr: "36 mois+", en: "36 months+" },
  "atrisk.selectAll": {
    fr: "Sélectionner tous les clients de cette page",
    en: "Select all customers on this page",
  },
  "atrisk.selectOne": {
    fr: "Sélectionner {id}",
    en: "Select {id}",
  },
  "atrisk.campaignBtn": { fr: "Ajouter à la campagne", en: "Add to campaign" },
  "atrisk.campaign": { fr: "Campagne", en: "Campaign" },
  "atrisk.campaignSent": {
    fr: "Campagne {id} envoyée pour {n} client(s).",
    en: "Campaign {id} sent for {n} customer(s).",
  },
  "atrisk.exportToast": { fr: "{n} clients exportés en CSV.", en: "{n} customers exported as CSV." },
  "atrisk.exportError": { fr: "Export impossible : {msg}", en: "Export failed: {msg}" },
  "atrisk.empty": { fr: "Aucun client ne correspond à ces filtres.", en: "No customer matches these filters." },
  "atrisk.showing": {
    fr: "Affichage {from}–{to} sur {total}",
    en: "Showing {from}–{to} of {total}",
  },
  "atrisk.prevPage": { fr: "Page précédente", en: "Previous page" },
  "atrisk.nextPage": { fr: "Page suivante", en: "Next page" },
  "atrisk.tableLabel": { fr: "Liste des clients à risque", en: "At-risk customer list" },

  // ----------------------------------------------------------- Profile
  "profile.backToList": { fr: "Retour à la liste", en: "Back to list" },
  "profile.id": { fr: "Client {id}", en: "Customer {id}" },
  "profile.stat.tenure": { fr: "Ancienneté", en: "Tenure" },
  "profile.stat.arpu": { fr: "ARPU", en: "ARPU" },
  "profile.stat.equipment": { fr: "Équipement", en: "Equipment" },
  "profile.stat.status": { fr: "Statut", en: "Status" },
  "profile.stat.tenureGroup": { fr: "Tranche", en: "Group" },
  "profile.stat.actualChurn": { fr: "Churn réel (test)", en: "Actual churn (test)" },
  "profile.stat.atRisk": { fr: "À risque", en: "At risk" },
  "profile.stat.stable": { fr: "Stable", en: "Stable" },
  "profile.stat.daysShort": { fr: "j", en: "d" },
  "profile.triggerCampaign": { fr: "Déclencher campagne", en: "Trigger campaign" },
  "profile.markContacted": { fr: "Marquer comme contacté", en: "Mark as contacted" },
  "profile.contactedToast": { fr: "{id} marqué comme contacté", en: "{id} marked as contacted" },
  "profile.campaignSent": { fr: "Campagne envoyée pour {id}.", en: "Campaign sent for {id}." },
  "profile.actionPlanned": {
    fr: "Action « {action} » planifiée pour {id}",
    en: "Action \"{action}\" scheduled for {id}",
  },
  "profile.whyRisk": { fr: "Pourquoi ce client est à risque", en: "Why this customer is at risk" },
  "profile.whyRiskSub": {
    fr: "Top {n} facteurs locaux · SHAP sur LightGBM",
    en: "Top {n} local factors · SHAP on LightGBM",
  },
  "profile.contrib.push": { fr: "Pousse vers le churn", en: "Pushes towards churn" },
  "profile.contrib.protect": { fr: "Protège du churn", en: "Protects from churn" },
  "profile.data.title": { fr: "Données client", en: "Customer data" },
  "profile.data.subtitle": { fr: "Profil et abonnement", en: "Profile and subscription" },
  "profile.data.marital": { fr: "Statut marital", en: "Marital status" },
  "profile.data.creditCard": { fr: "Carte de crédit", en: "Credit card" },
  "profile.data.area": { fr: "Zone", en: "Area" },
  "profile.data.plan": { fr: "Forfait", en: "Plan" },
  "profile.data.usage": { fr: "Usage moyen", en: "Avg usage" },
  "profile.data.prediction": { fr: "Prédiction", en: "Prediction" },
  "profile.data.churn": { fr: "Churn", en: "Churn" },
  "profile.data.stay": { fr: "Reste", en: "Stays" },
  "profile.history.title": { fr: "Historique d'usage", en: "Usage history" },
  "profile.history.subtitle": { fr: "6 derniers mois", en: "Last 6 months" },
  "profile.history.minutes": { fr: "Minutes (mou)", en: "Minutes (mou)" },
  "profile.history.minutesUnit": { fr: "min/mois", en: "min/month" },
  "profile.history.revenue": { fr: "Revenu mensuel", en: "Monthly revenue" },
  "profile.history.drop": { fr: "Drop / block rate", en: "Drop / block rate" },
  "profile.usageMin": { fr: "{n} min", en: "{n} min" },
  "profile.actions.title": { fr: "Actions recommandées", en: "Recommended actions" },
  "profile.actions.subtitle": { fr: "Suggestions priorisées par impact attendu", en: "Suggestions ranked by expected impact" },
  "profile.actions.cost": { fr: "Coût", en: "Cost" },
  "profile.actions.impact": { fr: "Impact", en: "Impact" },
  "profile.actions.newDevice": { fr: "Offrir un nouveau terminal", en: "Offer a new device" },
  "profile.actions.newDeviceDesc": {
    fr: "L'équipement de {n} j est un facteur dominant. Renouvellement subventionné.",
    en: "The {n}-day-old device is a dominant factor. Subsidised renewal.",
  },
  "profile.actions.customPlan": { fr: "Forfait personnalisé", en: "Custom plan" },
  "profile.actions.customPlanDesc": {
    fr: "Adapter le tarif à la baisse d'usage observée pour fidéliser le client.",
    en: "Adjust pricing to the observed usage drop to retain the customer.",
  },
  "profile.actions.retentionCall": { fr: "Appel de rétention", en: "Retention call" },
  "profile.actions.retentionCallDesc": {
    fr: "Conseiller dédié, créneau sous 48 h, script « risque élevé ».",
    en: "Dedicated advisor, slot within 48 h, \"high risk\" script.",
  },

  // ----------------------------------------------------------- Cohorts
  "cohort.title": { fr: "Cohortes", en: "Cohorts" },
  "cohort.subtitle": { fr: "Analyse comparative par segment et région", en: "Comparative analysis by segment and region" },
  "cohort.heatmap.title": { fr: "Taux de churn prédit par cohorte", en: "Predicted churn rate by cohort" },
  "cohort.heatmap.subtitle": { fr: "Tranches d'ancienneté × régions", en: "Tenure × regions" },
  "cohort.bar.title": { fr: "Taux de churn par ancienneté", en: "Churn rate by tenure" },
  "cohort.bar.subtitle": { fr: "Observé vs prédit (test set)", en: "Observed vs predicted (test set)" },
  "cohort.funnel.title": { fr: "Funnel de rétention", en: "Retention funnel" },
  "cohort.funnel.subtitle": { fr: "Du risque détecté au client retenu", en: "From detected risk to retained customer" },
  "cohort.segments.title": { fr: "Comparaison de segments", en: "Segment comparison" },
  "cohort.segments.subtitle": { fr: "High / mid / low value", en: "High / mid / low value" },
  "cohort.segments.label": { fr: "Comparaison de segments", en: "Segment comparison" },
  "cohort.segments.col.segment": { fr: "Segment", en: "Segment" },
  "cohort.segments.col.count": { fr: "Clients", en: "Customers" },
  "cohort.segments.col.churnRate": { fr: "Taux de churn", en: "Churn rate" },
  "cohort.segments.col.arpu": { fr: "ARPU moyen", en: "Avg ARPU" },
  "cohort.segments.col.tenure": { fr: "Ancienneté moy.", en: "Avg tenure" },
  "cohort.segments.col.score": { fr: "Score moyen", en: "Avg score" },
  "cohort.exportToast": { fr: "Segments exportés en CSV.", en: "Segments exported as CSV." },
  "cohort.monthsShort": { fr: "mois", en: "months" },

  // ---------------------------------------------------------- Insights
  "insights.title": { fr: "Insights modèle", en: "Model insights" },
  "insights.subtitle": {
    fr: "Stacking 5 bases · LightGBM + XGBoost + GBM + RF + CatBoost · meta-LR (C=10) · 40 features SHAP · seuil {threshold}",
    en: "5-base stacking · LightGBM + XGBoost + GBM + RF + CatBoost · meta-LR (C=10) · 40 SHAP features · threshold {threshold}",
  },
  "insights.viewReport": { fr: "Voir le rapport complet", en: "View full report" },
  "insights.retrain": { fr: "Réentraîner", en: "Retrain" },
  "insights.retrainToast": {
    fr: "Réentraînement déclenché. Vérifiez le statut du job dans 30 min.",
    en: "Retraining started. Check job status in 30 min.",
  },
  "insights.features.title": { fr: "Top 15 features", en: "Top 15 features" },
  "insights.features.subtitle": { fr: "Importance globale (gain LightGBM)", en: "Global importance (LightGBM gain)" },
  "insights.confusion.title": { fr: "Matrice de confusion", en: "Confusion matrix" },
  "insights.confusion.subtitle": { fr: "Test set · {n} clients", en: "Test set · {n} customers" },
  "insights.confusion.predChurn": { fr: "Prédit churn", en: "Predicted churn" },
  "insights.confusion.predStay": { fr: "Prédit reste", en: "Predicted stay" },
  "insights.confusion.actualChurn": { fr: "Réel churn", en: "Actual churn" },
  "insights.confusion.actualStay": { fr: "Réel reste", en: "Actual stay" },
  "insights.confusion.tp": { fr: "Vrais positifs", en: "True positives" },
  "insights.confusion.fp": { fr: "Faux positifs", en: "False positives" },
  "insights.confusion.fn": { fr: "Faux négatifs", en: "False negatives" },
  "insights.confusion.tn": { fr: "Vrais négatifs", en: "True negatives" },
  "insights.roc.title": { fr: "Courbe ROC", en: "ROC curve" },
  "insights.roc.subtitle": { fr: "Marqueur au seuil {threshold}", en: "Marker at threshold {threshold}" },
  "insights.roc.markerLabel": { fr: "seuil {threshold}", en: "threshold {threshold}" },
  "insights.roc.xLabel": { fr: "Axe X : taux de faux positifs", en: "X axis: false positive rate" },
  "insights.roc.yLabel": { fr: "Axe Y : taux de vrais positifs", en: "Y axis: true positive rate" },
  "insights.pr.title": { fr: "Courbe précision–rappel", en: "Precision–recall curve" },
  "insights.pr.subtitle": { fr: "Point optimal F1 mis en évidence", en: "F1-optimal point highlighted" },
  "insights.pr.marker": { fr: "F1 optimal", en: "F1 optimal" },
  "insights.pr.xLabel": { fr: "Axe X : rappel", en: "X axis: recall" },
  "insights.pr.yLabel": { fr: "Axe Y : précision", en: "Y axis: precision" },
  "insights.summary.title": { fr: "Modèle entraîné le {date}", en: "Model trained on {date}" },
  "insights.summary.desc": {
    fr: "Stacking de 5 modèles de base (avec CatBoost), méta-learner régression logistique (C = 10). Sélection top-40 features SHAP. Seuil {threshold} pour maximiser le rappel ({recall}). Évaluation sur {n} clients du hold-out test.",
    en: "Stacking of 5 base models (with CatBoost), logistic regression meta-learner (C = 10). Top-40 SHAP feature selection. Threshold {threshold} to maximise recall ({recall}). Evaluated on {n} hold-out test customers.",
  },

  // ---------------------------------------------------------- Settings
  "settings.title": { fr: "Paramètres", en: "Settings" },
  "settings.subtitle": {
    fr: "Configuration du dashboard et du modèle de production",
    en: "Dashboard and production model configuration",
  },
  "settings.model.title": { fr: "Modèle de production", en: "Production model" },
  "settings.model.subtitle": {
    fr: "Lecture seule — réglé pendant la phase d'entraînement",
    en: "Read-only — set during training",
  },
  "settings.model.architecture": { fr: "Architecture", en: "Architecture" },
  "settings.model.threshold": { fr: "Seuil opérationnel", en: "Operational threshold" },
  "settings.model.thresholdValue": {
    fr: "{value} (maximise F1)",
    en: "{value} (maximises F1)",
  },
  "settings.model.trainedAt": { fr: "Date d'entraînement", en: "Training date" },
  "settings.model.evaluatedOn": { fr: "Évalué sur", en: "Evaluated on" },
  "settings.model.evaluatedOnValue": {
    fr: "{n} clients (hold-out 20 %)",
    en: "{n} customers (20% hold-out)",
  },
  "settings.model.rocAuc": { fr: "ROC-AUC test", en: "Test ROC-AUC" },
  "settings.model.recall": { fr: "Recall test", en: "Test recall" },
  "settings.model.note": {
    fr: "Pour modifier ces valeurs, exécuter le notebook Production_Model.ipynb puis python -m app.build_cache côté backend.",
    en: "To change these values, run the Production_Model.ipynb notebook then python -m app.build_cache on the backend.",
  },
  "settings.appearance.title": { fr: "Apparence", en: "Appearance" },
  "settings.appearance.subtitle": { fr: "Personnalisation visuelle", en: "Visual customisation" },
  "settings.appearance.theme": { fr: "Thème", en: "Theme" },
  "settings.appearance.themeAria": { fr: "Choix du thème", en: "Theme choice" },
  "settings.appearance.themeLight": { fr: "Clair", en: "Light" },
  "settings.appearance.themeDark": { fr: "Sombre", en: "Dark" },
  "settings.appearance.language": { fr: "Langue de l'interface", en: "Interface language" },
  "settings.appearance.languageToast": {
    fr: "Langue changée : {label}.",
    en: "Language switched: {label}.",
  },
  "settings.notif.title": { fr: "Notifications", en: "Notifications" },
  "settings.notif.subtitle": { fr: "Alertes du navigateur", en: "Browser alerts" },
  "settings.notif.label": { fr: "Notifications navigateur", en: "Browser notifications" },
  "settings.notif.desc": {
    fr: "Recevoir une notification système quand un client à très haut risque est détecté.",
    en: "Receive a system notification when a very high-risk customer is detected.",
  },
  "settings.notif.enabled": { fr: "Activées", en: "Enabled" },
  "settings.notif.enable": { fr: "Activer", en: "Enable" },
  "settings.notif.granted": { fr: "Notifications navigateur activées.", en: "Browser notifications enabled." },
  "settings.notif.denied": { fr: "Permission refusée par le navigateur.", en: "Permission denied by browser." },
  "settings.notif.unsupported": {
    fr: "Les notifications navigateur ne sont pas supportées ici.",
    en: "Browser notifications are not supported here.",
  },
  "settings.backend.title": { fr: "Connexion au backend", en: "Backend connection" },
  "settings.backend.subtitle": { fr: "Diagnostic et données", en: "Diagnostics and data" },
  "settings.backend.url": { fr: "URL API", en: "API URL" },
  "settings.backend.status": { fr: "Statut", en: "Status" },
  "settings.backend.statusChecking": { fr: "Vérification…", en: "Checking…" },
  "settings.backend.statusDown": { fr: "Indisponible", en: "Unavailable" },
  "settings.backend.cacheLoadedAt": { fr: "Cache chargé à", en: "Cache loaded at" },
  "settings.backend.dashboardVersion": { fr: "Version dashboard", en: "Dashboard version" },
  "settings.backend.testConnection": { fr: "Tester la connexion", en: "Test connection" },
  "settings.backend.clearCache": { fr: "Vider le cache local", en: "Clear local cache" },
  "settings.backend.cacheCleared": { fr: "Cache local vidé.", en: "Local cache cleared." },
  "settings.account.title": { fr: "Compte", en: "Account" },
  "settings.account.subtitle": { fr: "Profil utilisateur (démo)", en: "User profile (demo)" },
  "settings.account.id": { fr: "Identifiant", en: "User ID" },
  "settings.account.role": { fr: "Rôle", en: "Role" },
  "settings.account.roleValue": { fr: "Analyste rétention", en: "Retention analyst" },
  "settings.account.org": { fr: "Organisation", en: "Organisation" },
  "settings.account.session": { fr: "Session", en: "Session" },
  "settings.account.sessionValue": { fr: "Démonstration locale", en: "Local demonstration" },
  "settings.account.authNote": {
    fr: "L'authentification réelle (OAuth/SAML, RBAC) sera ajoutée lors du déploiement en production.",
    en: "Real authentication (OAuth/SAML, RBAC) will be added when deployed to production.",
  },

  // -------------------------------------------------------- Notifications
  "notif.title": { fr: "Notifications", en: "Notifications" },
  "notif.subtitle": {
    fr: "{total} notifications · {alerts} alertes système, {campaigns} campagnes envoyées",
    en: "{total} notifications · {alerts} system alerts, {campaigns} campaigns sent",
  },
  "notif.subtitleEmpty": { fr: "Centre de notifications du dashboard", en: "Dashboard notification center" },
  "notif.alerts.title": { fr: "Alertes du modèle", en: "Model alerts" },
  "notif.alerts.subtitle": {
    fr: "Anomalies et événements détectés en continu",
    en: "Anomalies and events detected continuously",
  },
  "notif.alerts.empty": { fr: "Aucune alerte active.", en: "No active alert." },
  "notif.alerts.investigate": { fr: "Investiguer", en: "Investigate" },
  "notif.campaigns.title": { fr: "Historique des campagnes", en: "Campaign history" },
  "notif.campaigns.subtitle": {
    fr: "Campagnes de rétention déclenchées depuis le dashboard",
    en: "Retention campaigns triggered from the dashboard",
  },
  "notif.campaigns.empty": {
    fr: "Aucune campagne pour l'instant. Lancez-en une depuis la page Clients à risque.",
    en: "No campaign yet. Launch one from the At-risk customers page.",
  },
  "notif.campaigns.tableLabel": { fr: "Historique des campagnes", en: "Campaign history" },
  "notif.campaigns.col.id": { fr: "ID", en: "ID" },
  "notif.campaigns.col.type": { fr: "Type", en: "Type" },
  "notif.campaigns.col.count": { fr: "Clients ciblés", en: "Customers targeted" },
  "notif.campaigns.col.cost": { fr: "Coût", en: "Cost" },
  "notif.campaigns.col.roi": { fr: "ROI", en: "ROI" },
  "notif.campaigns.col.status": { fr: "Statut", en: "Status" },
  "notif.campaigns.col.sentAt": { fr: "Envoyée", en: "Sent" },
  "notif.campaigns.statusSent": { fr: "Envoyée", en: "Sent" },
  "notif.campaigns.statusFailed": { fr: "Échec", en: "Failed" },
  "notif.campaigns.statusPending": { fr: "En attente", en: "Pending" },
  "notif.relative.now": { fr: "à l'instant", en: "just now" },
  "notif.relative.min": { fr: "il y a {n} min", en: "{n} min ago" },
  "notif.relative.hour": { fr: "il y a {n} h", en: "{n} h ago" },
  "notif.relative.day": { fr: "il y a {n} j", en: "{n} d ago" },

  // ---------------------------------------------------- Sidebar (campaigns)
  "sidebar.campaigns": { fr: "Campagnes", en: "Campaigns" },
  "sidebar.campaignAnalytics": { fr: "Analytics campagnes", en: "Campaign analytics" },

  // ----------------------------------------------------------- Campaign UI
  "campaign.status.pending": { fr: "En attente", en: "Pending" },
  "campaign.status.sending": { fr: "En cours d'envoi", en: "Sending" },
  "campaign.status.completed": { fr: "Terminée", en: "Completed" },
  "campaign.status.cancelled": { fr: "Annulée", en: "Cancelled" },

  // --------------------------------------------------- Campaign type labels
  "campaign.type.sms.label": { fr: "SMS", en: "SMS" },
  "campaign.type.sms.desc": {
    fr: "Message texte court — large couverture, faible engagement",
    en: "Short text message — broad reach, low engagement",
  },
  "campaign.type.sms.message": {
    fr: "Bonjour, profitez d'une offre exclusive : -20% sur votre prochain forfait. Validité 14 jours. Réponse STOP pour ne plus recevoir.",
    en: "Hello, enjoy an exclusive offer: -20% on your next plan. Valid for 14 days. Reply STOP to unsubscribe.",
  },
  "campaign.type.email.label": { fr: "Email", en: "Email" },
  "campaign.type.email.desc": {
    fr: "Email personnalisé — coût quasi nul, faible taux d'ouverture",
    en: "Personalised email — near-zero cost, low open rate",
  },
  "campaign.type.email.message": {
    fr: "Bonjour, en tant que client fidèle, bénéficiez de notre offre découverte : 1 mois offert sur votre nouveau forfait. Voir conditions sur votre espace client.",
    en: "Hello, as a loyal customer, enjoy our discovery offer: 1 month free on your new plan. See terms in your customer area.",
  },
  "campaign.type.call.label": { fr: "Appel téléphonique", en: "Phone call" },
  "campaign.type.call.desc": {
    fr: "Conseiller dédié — fort engagement, coût élevé",
    en: "Dedicated advisor — strong engagement, high cost",
  },
  "campaign.type.call.message": {
    fr: "Script : présenter offre personnalisée, écouter les besoins, proposer renouvellement matériel subventionné si équipement > 1 an.",
    en: "Script: present a personalised offer, listen to needs, propose subsidised device renewal if equipment > 1 year old.",
  },
  "campaign.type.multi.label": { fr: "Multi-canal", en: "Multi-channel" },
  "campaign.type.multi.desc": {
    fr: "Séquence email → SMS → appel si pas de réponse",
    en: "Sequence email → SMS → call if no response",
  },
  "campaign.type.multi.message": {
    fr: "Séquence automatisée : email J0 avec offre, relance SMS J3, appel conseiller J7 si pas de clic ni de réponse.",
    en: "Automated sequence: email D0 with offer, SMS reminder D3, advisor call D7 if no click or response.",
  },

  // --------------------------------------------------- Top risk factors (API)
  "factor.equipment": { fr: "Équipement vieux", en: "Old device" },
  "factor.usageDrop": { fr: "Usage en baisse", en: "Usage drop" },
  "factor.callFailure": { fr: "Échec d'appel élevé", en: "High call failure rate" },
  "factor.overuse": { fr: "Dépassement forfait", en: "Plan overuse" },
  "factor.lowTenure": { fr: "Ancienneté faible", en: "Low tenure" },
  "factor.inactiveLines": { fr: "Lignes inactives", en: "Inactive lines" },
  "factor.none": { fr: "—", en: "—" },

  // --------------------------------------------------- Marital status (API)
  "marital.single": { fr: "Célibataire", en: "Single" },
  "marital.married": { fr: "Marié(e)", en: "Married" },
  "marital.divorced": { fr: "Divorcé(e)", en: "Divorced" },
  "marital.widowed": { fr: "Veuf/Veuve", en: "Widowed" },

  // ----------------------------------------------------- Plan names (API)
  "plan.premium": { fr: "Forfait Premium", en: "Premium plan" },
  "plan.essentiel": { fr: "Forfait Essentiel", en: "Essential plan" },
  "plan.famille": { fr: "Forfait Famille", en: "Family plan" },
  "plan.pro": { fr: "Forfait Pro", en: "Pro plan" },

  // --------------------------------------- Wizard labels (déjà bilingues)
  "wizard.perCustomer": { fr: "€/client", en: "€/customer" },
  "wizard.lift": { fr: "Lift", en: "Lift" },

  // -------------------------------------------------------- Campaign Wizard
  "wizard.title": { fr: "Nouvelle campagne de rétention", en: "New retention campaign" },
  "wizard.targetedN": { fr: "{n} clients ciblés", en: "{n} customers targeted" },
  "wizard.step.type": { fr: "Type", en: "Type" },
  "wizard.step.preview": { fr: "Aperçu ROI", en: "ROI preview" },
  "wizard.step.done": { fr: "Confirmation", en: "Confirmation" },
  "wizard.next": { fr: "Suivant", en: "Next" },
  "wizard.confirmSend": { fr: "Envoyer la campagne", en: "Send campaign" },
  "wizard.message": { fr: "Message", en: "Message" },
  "wizard.charCount": { fr: "{n} caractères", en: "{n} characters" },
  "wizard.estimating": { fr: "Estimation du ROI…", en: "Estimating ROI…" },
  "wizard.preview.customers": { fr: "Clients ciblés", en: "Targeted" },
  "wizard.preview.cost": { fr: "Coût total", en: "Total cost" },
  "wizard.preview.saved": { fr: "Revenu sauvé (estimation)", en: "Revenue saved (est.)" },
  "wizard.preview.roi": { fr: "ROI estimé", en: "Estimated ROI" },
  "wizard.roiNote": {
    fr: "ROI = (revenu sauvé − coût) / coût. Calculé avec : p_sauvé = lift × proba_churn ; revenu_sauvé = p_sauvé × ARPU × 12 mois.",
    en: "ROI = (revenue saved − cost) / cost. Formula: p_saved = lift × churn_proba ; revenue_saved = p_saved × ARPU × 12 months.",
  },
  "wizard.done.title": { fr: "Campagne {id} créée", en: "Campaign {id} created" },
  "wizard.done.desc": {
    fr: "{n} clients ciblés · coût {cost} €. Vous pouvez la suivre dans Campagnes.",
    en: "{n} customers targeted · cost €{cost}. Track it in Campaigns.",
  },
  "wizard.done.close": { fr: "Fermer", en: "Close" },

  // -------------------------------------------------------- Campaign detail
  "campaign.detail.back": { fr: "Retour aux campagnes", en: "Back to campaigns" },
  "campaign.detail.cancelled": { fr: "Campagne annulée.", en: "Campaign cancelled." },
  "campaign.detail.sending": { fr: "Envoi de la campagne en cours.", en: "Campaign sending in progress." },
  "campaign.detail.completed": { fr: "Campagne marquée comme terminée.", en: "Campaign marked as completed." },
  "campaign.detail.customers": { fr: "Clients", en: "Customers" },
  "campaign.detail.cost": { fr: "Coût total", en: "Total cost" },
  "campaign.detail.saved": { fr: "Revenu sauvé (est.)", en: "Revenue saved (est.)" },
  "campaign.detail.roi": { fr: "ROI", en: "ROI" },
  "campaign.detail.costPerCustomer": { fr: "Coût / client", en: "Cost / customer" },
  "campaign.detail.startSend": { fr: "Lancer l'envoi", en: "Start sending" },
  "campaign.detail.markCompleted": { fr: "Marquer terminée", en: "Mark completed" },
  "campaign.detail.cancelBtn": { fr: "Annuler la campagne", en: "Cancel campaign" },
  "campaign.detail.timeline": { fr: "Chronologie", en: "Timeline" },
  "campaign.detail.timelineSub": { fr: "Étapes du cycle de vie", en: "Lifecycle steps" },
  "campaign.detail.tl.created": { fr: "Créée", en: "Created" },
  "campaign.detail.tl.sent": { fr: "Envoi lancé", en: "Send started" },
  "campaign.detail.tl.completed": { fr: "Terminée", en: "Completed" },
  "campaign.detail.tl.cancelled": { fr: "Annulée", en: "Cancelled" },
  "campaign.detail.message": { fr: "Message envoyé", en: "Message sent" },
  "campaign.detail.targetedCustomers": { fr: "Clients ciblés", en: "Targeted customers" },
  "campaign.detail.targetedSub": { fr: "{n} clients dans cette campagne", en: "{n} customers in this campaign" },

  // ------------------------------------------------- Campaign analytics
  "campaignAnalytics.title": { fr: "Analytics campagnes", en: "Campaign analytics" },
  "campaignAnalytics.subtitle": {
    fr: "Vue agrégée sur le retour sur investissement des actions de rétention",
    en: "Aggregated view of retention actions return on investment",
  },
  "campaignAnalytics.emptyTitle": { fr: "Aucune campagne", en: "No campaigns yet" },
  "campaignAnalytics.emptyDesc": {
    fr: "Lancez votre première campagne depuis la liste des clients à risque pour voir les analytics ici.",
    en: "Launch your first campaign from the at-risk customer list to see analytics here.",
  },
  "campaignAnalytics.goAtRisk": { fr: "Voir les clients à risque", en: "View at-risk customers" },
  "campaignAnalytics.kpi.total": { fr: "Campagnes lancées", en: "Campaigns launched" },
  "campaignAnalytics.kpi.cost": { fr: "Coût cumulé", en: "Cumulative cost" },
  "campaignAnalytics.kpi.saved": { fr: "Revenu sauvé (est.)", en: "Saved revenue (est.)" },
  "campaignAnalytics.kpi.roi": { fr: "ROI global", en: "Overall ROI" },
  "campaignAnalytics.byStatus.title": { fr: "Répartition par statut", en: "Breakdown by status" },
  "campaignAnalytics.byStatus.subtitle": { fr: "Toutes campagnes confondues", en: "All campaigns combined" },
  "campaignAnalytics.net.title": { fr: "Bénéfice net estimé", en: "Estimated net benefit" },
  "campaignAnalytics.net.subtitle": { fr: "Revenu sauvé − coût total", en: "Saved revenue − total cost" },
  "campaignAnalytics.net.formula": {
    fr: "= {saved} € sauvés − {cost} € de campagnes",
    en: "= €{saved} saved − €{cost} in campaigns",
  },
  "campaignAnalytics.net.note": {
    fr: "Estimation basée sur le lift moyen de chaque canal et la probabilité de churn de chaque client ciblé.",
    en: "Estimation based on each channel's average lift and each targeted customer's churn probability.",
  },
  "campaignAnalytics.byType.title": { fr: "Performance par canal", en: "Performance by channel" },
  "campaignAnalytics.byType.subtitle": { fr: "Détail par type de campagne", en: "Detail by campaign type" },
  "campaignAnalytics.byType.col.type": { fr: "Type", en: "Type" },
  "campaignAnalytics.byType.col.count": { fr: "Campagnes", en: "Campaigns" },
  "campaignAnalytics.byType.col.customers": { fr: "Clients ciblés", en: "Targeted" },
  "campaignAnalytics.byType.col.cost": { fr: "Coût", en: "Cost" },
  "campaignAnalytics.byType.col.saved": { fr: "Sauvé", en: "Saved" },
  "campaignAnalytics.byType.col.roi": { fr: "ROI moyen", en: "Avg ROI" },
  "campaignAnalytics.roiChart.title": { fr: "ROI moyen par canal", en: "Average ROI by channel" },
  "campaignAnalytics.roiChart.subtitle": { fr: "Multiplicateur d'investissement", en: "Investment multiplier" },

  // --------------------------------------------------------------- Errors
  "error.connection": {
    fr: "Connexion impossible au backend ({url}). Lancez le serveur FastAPI : cd backend && uvicorn app.main:app --port 8000",
    en: "Cannot connect to backend ({url}). Start the FastAPI server: cd backend && uvicorn app.main:app --port 8000",
  },
  "error.customerNotFound": {
    fr: "Client {id} introuvable",
    en: "Customer {id} not found",
  },
} as const satisfies Record<string, Dict>;

export type TranslationKey = keyof typeof translations;

// Substitution simple {key} -> value
export const interpolate = (template: string, vars?: Record<string, string | number>): string => {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    k in vars ? String(vars[k]) : `{${k}}`,
  );
};
