CREATE TABLE "dossiers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"numero" text NOT NULL,
	"demandeur" text NOT NULL,
	"entreprise" text NOT NULL,
	"type" text NOT NULL,
	"localisation" text NOT NULL,
	"commune" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"taille" text NOT NULL,
	"status" text DEFAULT 'en_attente' NOT NULL,
	"date_creation" date DEFAULT now() NOT NULL,
	"date_modification" date DEFAULT now() NOT NULL,
	"agent" text,
	"responsable" text,
	"montant" bigint NOT NULL,
	"documents" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "dossiers_numero_unique" UNIQUE("numero")
);
--> statement-breakpoint
CREATE TABLE "infractions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"panneau_id" uuid,
	"type" text NOT NULL,
	"localisation" text NOT NULL,
	"commune" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"date_constat" date DEFAULT now() NOT NULL,
	"agent" text NOT NULL,
	"description" text NOT NULL,
	"photo" text,
	"amende" bigint NOT NULL,
	"status" text DEFAULT 'constate' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paiements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"numero" text NOT NULL,
	"montant" bigint NOT NULL,
	"date" date DEFAULT now() NOT NULL,
	"methode" text NOT NULL,
	"status" text DEFAULT 'en_attente' NOT NULL,
	"reference" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "paiements_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
CREATE TABLE "panneaux" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dossier_id" uuid,
	"type" text NOT NULL,
	"localisation" text NOT NULL,
	"commune" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"taille" text NOT NULL,
	"proprietaire" text NOT NULL,
	"date_installation" date NOT NULL,
	"date_expiration" date NOT NULL,
	"status" text DEFAULT 'actif' NOT NULL,
	"qr_code" text DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "infractions" ADD CONSTRAINT "infractions_panneau_id_panneaux_id_fk" FOREIGN KEY ("panneau_id") REFERENCES "public"."panneaux"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paiements" ADD CONSTRAINT "paiements_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "panneaux" ADD CONSTRAINT "panneaux_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE set null ON UPDATE no action;