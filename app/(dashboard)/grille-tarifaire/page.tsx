'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { TableProperties } from 'lucide-react'

const tarifs = [
  { type: 'Panneau publicitaire', taille: 'Petit (moins de 4m2)', tarif: 150000, unite: 'mois' },
  { type: 'Panneau publicitaire', taille: 'Moyen (4m2 - 12m2)', tarif: 350000, unite: 'mois' },
  { type: 'Panneau publicitaire', taille: 'Grand (plus de 12m2)', tarif: 750000, unite: 'mois' },
  { type: 'Enseigne commerciale', taille: 'Standard', tarif: 100000, unite: 'mois' },
  { type: 'Enseigne commerciale', taille: 'Lumineuse', tarif: 200000, unite: 'mois' },
  { type: 'Ecran LED', taille: 'Petit', tarif: 500000, unite: 'mois' },
  { type: 'Ecran LED', taille: 'Grand', tarif: 1500000, unite: 'mois' },
  { type: 'Affiche temporaire', taille: 'Standard', tarif: 50000, unite: 'semaine' },
  { type: 'Banderole', taille: 'Standard', tarif: 75000, unite: 'semaine' }
]

const zones = [
  { nom: 'Zone A (Centre-ville)', coefficient: 1.5 },
  { nom: 'Zone B (Axes principaux)', coefficient: 1.2 },
  { nom: 'Zone C (Peripherie)', coefficient: 1.0 }
]

export default function GrilleTarifairePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-3">
          <TableProperties className="h-7 w-7 text-primary" />
          Grille tarifaire
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Tarifs officiels des redevances publicitaires a Kinshasa
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Tarifs de base</CardTitle>
            <CardDescription>Redevances selon le type et la taille de l&apos;installation</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Taille</TableHead>
                    <TableHead className="text-right">Tarif (FC)</TableHead>
                    <TableHead>Unite</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tarifs.map((tarif, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{tarif.type}</TableCell>
                      <TableCell>{tarif.taille}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {new Intl.NumberFormat('fr-CD').format(tarif.tarif)} FC
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">/{tarif.unite}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Coefficients de zone</CardTitle>
            <CardDescription>Multiplicateurs selon l&apos;emplacement</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {zones.map((zone, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg border">
                  <span className="font-medium text-sm">{zone.nom}</span>
                  <Badge variant={zone.coefficient > 1 ? 'default' : 'secondary'}>
                    x{zone.coefficient}
                  </Badge>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Le tarif final est calcule en multipliant le tarif de base par le coefficient de zone.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Frais additionnels</CardTitle>
          <CardDescription>Autres frais applicables</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="p-4 rounded-lg border">
              <p className="text-sm text-muted-foreground">Frais de dossier</p>
              <p className="text-xl font-bold">50 000 FC</p>
            </div>
            <div className="p-4 rounded-lg border">
              <p className="text-sm text-muted-foreground">Inspection initiale</p>
              <p className="text-xl font-bold">100 000 FC</p>
            </div>
            <div className="p-4 rounded-lg border">
              <p className="text-sm text-muted-foreground">Renouvellement</p>
              <p className="text-xl font-bold">25 000 FC</p>
            </div>
            <div className="p-4 rounded-lg border">
              <p className="text-sm text-muted-foreground">Amende retard</p>
              <p className="text-xl font-bold text-destructive">10% / mois</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
