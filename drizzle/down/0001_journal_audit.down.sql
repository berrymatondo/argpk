-- Retour arrière de 0001_journal_audit.
-- ⚠️ Supprime définitivement le journal d'audit et l'historique des statuts.
-- À exécuter manuellement (console Neon ou psql), puis retirer l'entrée correspondante
-- de drizzle.__drizzle_migrations si la migration avait été appliquée via drizzle-kit.

DROP TABLE IF EXISTS "historique_statuts";
DROP TABLE IF EXISTS "audit_log";
