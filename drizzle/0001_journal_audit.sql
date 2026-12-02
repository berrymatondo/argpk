CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"profil" text NOT NULL,
	"action" text NOT NULL,
	"entite" text NOT NULL,
	"entite_id" text NOT NULL,
	"libelle" text NOT NULL,
	"avant" jsonb,
	"apres" jsonb
);
--> statement-breakpoint
CREATE TABLE "historique_statuts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"profil" text NOT NULL,
	"entite" text NOT NULL,
	"entite_id" text NOT NULL,
	"ancien_statut" text,
	"nouveau_statut" text NOT NULL,
	"motif" text
);
--> statement-breakpoint
CREATE INDEX "audit_log_created_at_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_log_entite_idx" ON "audit_log" USING btree ("entite","entite_id");--> statement-breakpoint
CREATE INDEX "historique_statuts_entite_idx" ON "historique_statuts" USING btree ("entite","entite_id");