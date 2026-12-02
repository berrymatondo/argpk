# ARGPK 360 — Analyse de l'existant et plan de migration non destructif

*Version 1 — 1er décembre 2026. Référence : cahier des charges « Master Prompt ARGPK 360 » (reçu tronqué à la section 9.6).*

---

## 1. État des lieux

### 1.1 Stack technique

| Élément | Existant | Cible du cahier des charges | Décision proposée |
|---|---|---|---|
| Framework | Next.js 16.2 (App Router), React 19, TypeScript | Identique | Conserver |
| UI | Tailwind 4, shadcn/ui, Lucide, Recharts | Identique | Conserver |
| Base de données | PostgreSQL **Neon** (serverless) via **Drizzle ORM** | PostgreSQL + PostGIS, Supabase « si aucune infrastructure équivalente » | Conserver Neon + Drizzle ; activer l'extension **PostGIS** sur Neon |
| Migrations | `drizzle-kit push` (aucun historique) | Migrations versionnées et réversibles | Passer à `drizzle-kit generate` + dossier `drizzle/` versionné |
| Cartographie | **Leaflet** + tuiles OpenStreetMap | MapLibre GL JS | Conserver Leaflet (pas de dépendance redondante) + plugins : regroupement, chaleur, dessin |
| Authentification | **Aucune** | Auth + rôles + MFA | À créer (voir décision n°1) |
| Exports | jsPDF, ExcelJS, QRCode (ajoutés récemment) | PDF institutionnels, QR | Conserver, étendre au passeport numérique |
| Validation | Zod et React Hook Form présents mais peu utilisés côté serveur | Zod partout | Généraliser la validation dans les Server Actions |
| Gestion de versions | **Pas de dépôt git** | — | `git init` + commit initial **avant toute évolution** |

### 1.2 Routes existantes (toutes à conserver)

`/` tableau de bord · `/dossiers` · `/cadastre` · `/paiements` · `/grille-tarifaire` · `/inspections` · `/statistiques` · `/rapports` · `/parametres`

### 1.3 Modèle de données (4 tables)

- **dossiers** : demandes d'autorisation (statuts `en_attente`, `en_cours`, `accepte`, `refuse`), montant en FC.
- **panneaux** : supports (statuts `actif`, `expire`, `illegal`), lien optionnel vers un dossier, `qr_code` texte libre.
- **paiements** : liés à un dossier (statuts `paye`, `en_attente`, `echoue`).
- **infractions** : liées optionnellement à un panneau.

Il n'existe aucune table pour : utilisateurs, rôles, organisations (annonceurs/régies), autorisations, tarifs, inspections, missions, documents, photos, journal d'audit ou historique des statuts.

### 1.4 Données fictives ou simulées identifiées

| Emplacement | Nature |
|---|---|
| `components/header-actions.tsx` | Notifications codées en dur ; dialogues « Déclarer un panneau », « Lancer une inspection », etc. qui n'affichent qu'un toast |
| `app/(dashboard)/parametres/page.tsx` | Profil, préférences et changement de mot de passe simulés (aucune persistance) |
| `app/(dashboard)/grille-tarifaire/page.tsx` | Tarifs et coefficients de zone codés en dur |
| `app/(dashboard)/statistiques/statistiques-client.tsx` | Courbe de tendance (`trendData`) codée en dur |
| `app/(dashboard)/inspections/inspections-client.tsx` | Liste d'inspecteurs codée en dur ; « Programmer une inspection », « Affecter une mission », « Ajouter un exploitant », « Accorder une autorisation » non persistés |
| `lib/mock-data.ts` | Jeu de démonstration utilisé uniquement par `scripts/seed.ts` |

### 1.5 Risques constatés

1. **Sécurité critique** : aucune authentification. Toutes les Server Actions (création, modification, suppression de dossiers, paiements, panneaux, infractions) sont appelables par n'importe quel visiteur du site déployé.
2. **Pas de traçabilité** : aucun journal d'audit, aucun historique des changements de statut.
3. **`typescript.ignoreBuildErrors: true`** dans `next.config.mjs` : des erreurs de type peuvent partir en production.
4. **Pas de dépôt git** : aucune possibilité de revenir en arrière après une évolution.
5. **Liste des communes incomplète** : `lib/constants.ts` en compte 23 ; **Kisenso** manque par rapport aux 24 communes officielles.
6. **Montants stockés sans devise** : tout est implicitement en CDF ; l'ajout de l'USD exige une colonne de devise.

---

## 2. Principes de migration

- **Additif d'abord** : nouvelles tables et colonnes nullable ; les colonnes existantes ne sont ni renommées ni supprimées pendant la transition.
- **Une migration Drizzle versionnée par lot**, avec script de retour arrière (`down`) quand c'est possible.
- **Routes existantes conservées** ; les nouveaux modules ajoutent des routes, la navigation est regroupée par sections.
- **Aucune simulation nouvelle** : un module non terminé est masqué ou marqué « Indisponible ».
- **Données de production jamais modifiées pour une démonstration** ; le jeu de démo reste dans `scripts/seed.ts`, sur une base dédiée.
- **Chaque lot est livré testable** : vérification TypeScript, scénario manuel documenté, et à terme des tests automatisés sur la logique métier (workflow, tarification).

---

## 3. Feuille de route par phases

### Phase 0 — Fondations (prérequis à tout le reste)

| Lot | Contenu |
|---|---|
| 0.1 | `git init`, `.gitignore` vérifié, commit de l'état actuel |
| 0.2 | Passage aux migrations versionnées ; migration « zéro » qui reflète le schéma actuel sans le modifier |
| 0.3 | Authentification (comptes internes) + rôles : `admin`, `direction`, `agent_instructeur`, `inspecteur`, `financier`, `lecteur` ; périmètre par commune |
| 0.4 | Protection de **toutes** les Server Actions et pages existantes par rôle ; validation Zod côté serveur |
| 0.5 | Journal d'audit (`audit_log` : qui, rôle, quand, action, entité, avant/après) et table `historique_statuts` |
| 0.6 | Retrait de `ignoreBuildErrors` après correction des erreurs ; ajout de Kisenso ; fuseau `Africa/Kinshasa` centralisé ; colonne `devise` (`CDF` par défaut) sur les montants |
| 0.7 | Navigation regroupée (Pilotage, Gestion opérationnelle, Gestion financière, Gouvernance), fil d'Ariane, palette Ctrl/Cmd + K, éléments filtrés par rôle |

### Phase 1 — Cadastre intelligent (priorité n°1)

1. **Référentiel support** : extension de `panneaux` en vrai registre (identifiant public stable, UUID interne, dimensions numériques, faces, surface calculée, éclairage, technologie, état, quartier/avenue, précision GPS, agent recenseur, exploitant, annonceur, régie). Colonnes ajoutées, `taille` texte conservé pour l'historique.
2. **PostGIS** : colonne `geom geography(Point)` alimentée depuis latitude/longitude, index spatial.
3. **Limites communales** : import d'une source officielle **validée par l'ARGPK** (voir décision n°3) dans une table `communes` (polygones).
4. **Carte** : Leaflet + regroupement des marqueurs, couches activables (autorisés, expirés, non conformes, impayés, zones réglementées/interdites, densité), chaleur, recherche par coordonnées, mesure, dessin de zone, plein écran.
5. **Interface en 3 zones** (filtres et liste | carte | fiche) ; panneaux coulissants sur mobile.
6. **Fiche support 360°** : identification, localisation, caractéristiques, administratif, financier, conformité, actions, journal d'activité.
7. **Photos et documents** : stockage objet sécurisé (voir décision n°4).
8. **Qualité des données** : doublons potentiels (distance + type + propriétaire), coordonnées hors Kinshasa, supports sans propriétaire ou sans autorisation, surfaces incohérentes, photos manquantes ; fusion uniquement après validation humaine.

### Phase 2 — Passeport numérique et QR code

- Identifiant public au format configurable (ex. `ARGPK-KIN-GOM-2026-000001`), attribué une seule fois, jamais réutilisé ; références historiques conservées dans une colonne dédiée.
- `public_token` aléatoire non prévisible ; QR code = URL `/verification/support/[publicToken]` uniquement.
- Page publique sans authentification, limitée aux champs publiables ; signalement d'anomalie avec protection anti-spam.
- Génération individuelle et par lot (PNG, SVG, PDF), révocation, régénération, historique.
- Passeport PDF basé sur le moteur PDF existant (`lib/reports/`), **sans signature ni cachet simulés**.
- Mode scanner mobile pour les inspecteurs ; hors connexion (PWA + IndexedDB) dans un second temps.

### Phase 3 — Portail annonceurs et régies (`/portail`)

- Comptes externes séparés des comptes internes, organisations, invitations, MFA.
- Formulaire de demande en 8 étapes avec brouillon automatique.
- **Workflow côté serveur** (machine à états) : transitions autorisées par rôle, chaque transition journalisée. Le workflow sera validé par les responsables de l'ARGPK avant la mise en production.
- Correspondance avec les statuts actuels des dossiers : `en_attente` → SOUMIS, `en_cours` → EN INSTRUCTION, `accepte` → AUTORISATION DÉLIVRÉE, `refuse` → REJETÉ. L'ancienne colonne reste lisible pendant la transition.

### Phases suivantes (à détailler à réception de la suite du cahier des charges)

Recouvrement, prévisions budgétaires, observatoire, ARGPK Intelligence, missions terrain, documentation réglementaire, internationalisation (lingala, anglais).

---

## 4. Avancement

### Phase 0 — réalisée le 1er décembre 2026 (adaptée aux décisions ci-dessous)

| Lot | État |
|---|---|
| 0.1 git | Non fait — gestion de versions assurée par l'équipe |
| 0.2 Migrations versionnées | Fait : `drizzle/0000_socle.sql`, `drizzle/0001_journal_audit.sql`, script `db:marquer-socle` (voir `docs/migrations.md`). **Migration 0001 pas encore appliquée à la base.** |
| 0.3 Comptes et rôles | Remplacé, à la demande, par un **choix de profil au premier écran** (`/profil`, cookie) : 6 profils, navigation, tableau de bord et actions adaptés. Aucune sécurité réelle. |
| 0.4 Garde des actions | Fait : chaque Server Action vérifie la permission du profil et valide ses données (Zod) |
| 0.5 Journal d'audit | Fait : écriture à chaque opération + historique des statuts ; page `/journal` |
| 0.6 Corrections | Fait : Kisenso ajoutée (24 communes), fuseau Africa/Kinshasa pour les dates serveur, `ignoreBuildErrors` retiré. Colonne de devise reportée à la phase financière. |
| 0.7 Navigation | Fait : sections regroupées, fil d'Ariane, palette Ctrl/Cmd + K, mode sombre, alertes réelles dans l'en-tête |

Simulations restantes, à traiter dans les phases suivantes : paramètres du profil, grille tarifaire codée en dur, courbe de tendance des statistiques, et dans Inspections « Programmer une inspection », « Affecter une mission », « Ajouter un exploitant », « Accorder une autorisation ».

## 5. Décisions

| # | Sujet | Recommandation |
|---|---|---|
| 1 | Système d'authentification | **Décidé : pas d'authentification pour le moment**, profils choisis au premier écran |
| 2 | Gestion de versions | **Décidé : gérée par l'équipe** |
| 3 | Limites des 24 communes | Source à fournir ou valider par l'ARGPK (ex. référentiel administratif OCHA/HDX pour la RDC, ou OpenStreetMap) ; aucune frontière ne sera dessinée à la main |
| 4 | Stockage des photos et documents | Vercel Blob (déploiement actuel sur Vercel) ou équivalent S3 |
| 5 | Vue satellite | Uniquement si un fournisseur sous licence est configuré |
| 6 | Base de démonstration | Une branche Neon séparée pour les essais, pour ne pas toucher aux données réelles |
| 7 | Suite du cahier des charges | Le texte reçu s'arrête à la section 9.6 « Suivi du dossier » |
