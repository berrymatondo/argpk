import {
  pgTable,
  text,
  date,
  doublePrecision,
  bigint,
  timestamp,
  uuid,
  jsonb,
  index
} from 'drizzle-orm/pg-core'

export const dossiers = pgTable('dossiers', {
  id: uuid('id').primaryKey().defaultRandom(),
  numero: text('numero').notNull().unique(),
  demandeur: text('demandeur').notNull(),
  entreprise: text('entreprise').notNull(),
  type: text('type', { enum: ['panneau', 'led', 'affiche', 'enseigne'] }).notNull(),
  localisation: text('localisation').notNull(),
  commune: text('commune').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  taille: text('taille').notNull(),
  status: text('status', { enum: ['en_attente', 'en_cours', 'accepte', 'refuse'] })
    .notNull()
    .default('en_attente'),
  dateCreation: date('date_creation').notNull().defaultNow(),
  dateModification: date('date_modification').notNull().defaultNow(),
  agent: text('agent'),
  responsable: text('responsable'),
  montant: bigint('montant', { mode: 'number' }).notNull(),
  documents: text('documents').array().notNull().default([]),
  createdAt: timestamp('created_at').notNull().defaultNow()
})

export const panneaux = pgTable('panneaux', {
  id: uuid('id').primaryKey().defaultRandom(),
  dossierId: uuid('dossier_id').references(() => dossiers.id, { onDelete: 'set null' }),
  type: text('type', { enum: ['panneau', 'led', 'affiche', 'enseigne'] }).notNull(),
  localisation: text('localisation').notNull(),
  commune: text('commune').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  taille: text('taille').notNull(),
  proprietaire: text('proprietaire').notNull(),
  dateInstallation: date('date_installation').notNull(),
  dateExpiration: date('date_expiration').notNull(),
  status: text('status', { enum: ['actif', 'expire', 'illegal'] }).notNull().default('actif'),
  qrCode: text('qr_code').notNull().default(''),
  createdAt: timestamp('created_at').notNull().defaultNow()
})

export const paiements = pgTable('paiements', {
  id: uuid('id').primaryKey().defaultRandom(),
  dossierId: uuid('dossier_id')
    .notNull()
    .references(() => dossiers.id, { onDelete: 'cascade' }),
  numero: text('numero').notNull(),
  montant: bigint('montant', { mode: 'number' }).notNull(),
  date: date('date').notNull().defaultNow(),
  methode: text('methode', { enum: ['mobile_money', 'carte', 'virement'] }).notNull(),
  status: text('status', { enum: ['paye', 'en_attente', 'echoue'] }).notNull().default('en_attente'),
  reference: text('reference').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow()
})

export const infractions = pgTable('infractions', {
  id: uuid('id').primaryKey().defaultRandom(),
  panneauId: uuid('panneau_id').references(() => panneaux.id, { onDelete: 'set null' }),
  type: text('type', {
    enum: ['sans_autorisation', 'zone_interdite', 'non_conforme', 'expiration']
  }).notNull(),
  localisation: text('localisation').notNull(),
  commune: text('commune').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  dateConstat: date('date_constat').notNull().defaultNow(),
  agent: text('agent').notNull(),
  description: text('description').notNull(),
  photo: text('photo'),
  amende: bigint('amende', { mode: 'number' }).notNull(),
  status: text('status', { enum: ['constate', 'notifie', 'paye', 'demolition'] })
    .notNull()
    .default('constate'),
  createdAt: timestamp('created_at').notNull().defaultNow()
})

/* ------------------------------------------------------------------ */
/* Traçabilité (ARGPK 360 – phase 0)                                   */
/* ------------------------------------------------------------------ */

/** Journal d'audit : une ligne par opération d'écriture. */
export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    /** Profil ayant effectué l'action (sera remplacé par l'utilisateur authentifié). */
    profil: text('profil').notNull(),
    action: text('action', { enum: ['creation', 'modification', 'suppression', 'statut'] }).notNull(),
    entite: text('entite', { enum: ['dossier', 'panneau', 'paiement', 'infraction'] }).notNull(),
    entiteId: text('entite_id').notNull(),
    /** Libellé lisible (numéro de dossier, référence de paiement…). */
    libelle: text('libelle').notNull(),
    avant: jsonb('avant'),
    apres: jsonb('apres')
  },
  (t) => [index('audit_log_created_at_idx').on(t.createdAt), index('audit_log_entite_idx').on(t.entite, t.entiteId)]
)

/** Historique des changements de statut, toutes entités confondues. */
export const historiqueStatuts = pgTable(
  'historique_statuts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    profil: text('profil').notNull(),
    entite: text('entite', { enum: ['dossier', 'panneau', 'paiement', 'infraction'] }).notNull(),
    entiteId: text('entite_id').notNull(),
    ancienStatut: text('ancien_statut'),
    nouveauStatut: text('nouveau_statut').notNull(),
    motif: text('motif')
  },
  (t) => [index('historique_statuts_entite_idx').on(t.entite, t.entiteId)]
)
