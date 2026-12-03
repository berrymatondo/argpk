# Migrations de base de données

Depuis ARGPK 360 (phase 0), le schéma évolue par **migrations versionnées** dans `drizzle/`, et non plus par `drizzle-kit push`.

| Fichier | Contenu |
|---|---|
| `drizzle/0000_socle.sql` | Les 4 tables historiques (`dossiers`, `panneaux`, `paiements`, `infractions`), identiques au schéma déjà en place |
| `drizzle/0001_journal_audit.sql` | **Ajout** des tables `audit_log` et `historique_statuts` (aucune table existante n'est modifiée) |
| `drizzle/down/0001_journal_audit.down.sql` | Retour arrière manuel de la 0001 |

## Base existante (cas actuel) : à faire une seule fois

La base contient déjà les tables du socle. Il faut l'indiquer à Drizzle avant d'appliquer les migrations suivantes :

```bash
npm run db:marquer-socle   # vérifie les 4 tables, puis marque 0000_socle comme appliquée
npm run db:migrate         # applique 0001_journal_audit (et les suivantes)
```

> Conseil : faites d'abord l'essai sur une **branche Neon** (copie instantanée de la base), puis sur la base principale.

## Base vide (nouvel environnement)

```bash
npm run db:migrate   # crée tout le schéma
npm run db:seed      # facultatif : données de démonstration
```

## Faire évoluer le schéma

1. Modifier `lib/db/schema.ts` (privilégier les ajouts : nouvelles tables, colonnes facultatives ou avec valeur par défaut).
2. `npm run db:generate -- --name=description_courte` puis relire le SQL généré.
3. Écrire le retour arrière dans `drizzle/down/<numéro>_<nom>.down.sql` quand c'est possible.
4. Tester sur une branche Neon, puis `npm run db:migrate`.

`npm run db:push` reste disponible pour un prototype local jetable, mais ne doit plus être utilisé sur la base partagée.

## Remplir le journal pour une démonstration (facultatif)

```bash
npm run db:seed-audit              # reconstitue un historique à partir des données existantes
npm run db:seed-audit -- --clean   # retire uniquement ces entrées de démonstration
```

Les entrées créées portent `"_demo": true` (colonne `apres`) et un motif `[démo]` dans `historique_statuts`.

## Si la migration 0001 n'est pas encore appliquée

L'application continue de fonctionner : les opérations sont enregistrées normalement, seul le journal d'audit est ignoré (une erreur est écrite dans les logs serveur), et la page « Journal d'audit » affiche un message explicatif.
