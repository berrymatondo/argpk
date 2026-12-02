'use client'

import { useState } from 'react'
import { Filter, Calendar } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ExportMenu } from '@/components/export-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts'
import type { Dossier, Panneau, StatCommune } from '@/lib/types'


const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)']

const trendData = [
  { mois: 'Sept', dossiers: 45, autorisations: 38, infractions: 12 },
  { mois: 'Oct', dossiers: 52, autorisations: 44, infractions: 15 },
  { mois: 'Nov', dossiers: 48, autorisations: 41, infractions: 8 },
  { mois: 'Dec', dossiers: 61, autorisations: 55, infractions: 18 },
  { mois: 'Jan', dossiers: 55, autorisations: 48, infractions: 14 },
  { mois: 'Fev', dossiers: 58, autorisations: 52, infractions: 11 }
]

export default function StatistiquesClient({
  dossiers,
  panneaux,
  statsParCommune
}: {
  dossiers: Dossier[]
  panneaux: Panneau[]
  statsParCommune: StatCommune[]
}) {
  const pieData = [
    { name: 'Panneaux', value: panneaux.filter(p => p.type === 'panneau').length },
    { name: 'LED', value: panneaux.filter(p => p.type === 'led').length },
    { name: 'Enseignes', value: panneaux.filter(p => p.type === 'enseigne').length },
    { name: 'Affiches', value: panneaux.filter(p => p.type === 'affiche').length }
  ]
  const [period, setPeriod] = useState('6months')
  const [communeFilter, setCommuneFilter] = useState('all')

  const topCommunes = communeFilter === 'all' 
    ? statsParCommune.slice(0, 6)
    : statsParCommune.filter(c => c.commune === communeFilter)
  
  const filteredStats = communeFilter === 'all'
    ? statsParCommune
    : statsParCommune.filter(c => c.commune === communeFilter)

  const totalPanneaux = filteredStats.reduce((acc, c) => acc + c.panneaux, 0)
  const totalRevenus = filteredStats.reduce((acc, c) => acc + c.revenus, 0)
  const totalInfractions = filteredStats.reduce((acc, c) => acc + c.infractions, 0)
  const dossiersAcceptes = dossiers.filter(d => d.status === 'accepte').length
  const tauxAcceptation = dossiers.length ? Math.round((dossiersAcceptes / dossiers.length) * 100) : 0

  const periodLabel = period === '6months' ? '6 derniers mois' : period === '12months' ? '12 derniers mois' : 'Année en cours'

  const handleExport = async (format: 'pdf' | 'xlsx') => {
    const { exportStatistiques } = await import('@/lib/reports')
    const scopedPanneaux = communeFilter === 'all' ? panneaux : panneaux.filter(p => p.commune === communeFilter)
    const scopedDossiers = communeFilter === 'all' ? dossiers : dossiers.filter(d => d.commune === communeFilter)
    await exportStatistiques(
      { statsParCommune: filteredStats, dossiers: scopedDossiers, panneaux: scopedPanneaux },
      format,
      { periodLabel, communeLabel: communeFilter === 'all' ? 'Toutes les communes' : `Commune : ${communeFilter}` }
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Statistiques</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Analyses et rapports de l&apos;activite publicitaire
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 flex-wrap">
          <div className="flex gap-2">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="flex-1 sm:w-[160px]">
                <Calendar className="mr-2 h-4 w-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="6months">6 derniers mois</SelectItem>
                <SelectItem value="12months">12 derniers mois</SelectItem>
                <SelectItem value="year">Annee en cours</SelectItem>
              </SelectContent>
            </Select>
            <Select value={communeFilter} onValueChange={setCommuneFilter}>
              <SelectTrigger className="flex-1 sm:w-[160px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les communes</SelectItem>
                {statsParCommune.map(s => (
                  <SelectItem key={s.commune} value={s.commune}>{s.commune}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <ExportMenu onExport={handleExport} label="Statistiques" className="flex-1 sm:flex-none" />
          </div>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total panneaux
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPanneaux}</div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Revenus totaux
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Intl.NumberFormat('fr-CD', {
                style: 'currency',
                currency: 'CDF',
                notation: 'compact'
              }).format(totalRevenus)}
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Taux d&apos;acceptation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{tauxAcceptation}%</div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Infractions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{totalInfractions}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenus par commune</CardTitle>
            <CardDescription>Top {topCommunes.length} des communes generatrices de revenus</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCommunes} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    type="number"
                    className="text-xs fill-muted-foreground"
                    tickFormatter={(value) => `${(value / 1000000).toFixed(0)}M`}
                  />
                  <YAxis 
                    type="category"
                    dataKey="commune"
                    className="text-xs fill-muted-foreground"
                    width={80}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)'
                    }}
                    formatter={(value: number) => [
                      new Intl.NumberFormat('fr-CD', {
                        style: 'currency',
                        currency: 'CDF',
                        maximumFractionDigits: 0
                      }).format(value),
                      'Revenus'
                    ]}
                  />
                  <Bar dataKey="revenus" fill="var(--primary)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Repartition par type</CardTitle>
            <CardDescription>Distribution des installations publicitaires</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Evolution mensuelle</CardTitle>
          <CardDescription>Tendances des dossiers, autorisations et infractions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="mois"
                  className="text-xs fill-muted-foreground"
                />
                <YAxis className="text-xs fill-muted-foreground" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)'
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="dossiers"
                  name="Dossiers"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="autorisations"
                  name="Autorisations"
                  stroke="var(--chart-2)"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="infractions"
                  name="Infractions"
                  stroke="var(--chart-5)"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Statistiques par commune</CardTitle>
          <CardDescription>Donnees detaillees pour chaque commune</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-3 text-left font-medium">Commune</th>
                  <th className="py-3 text-right font-medium">Panneaux</th>
                  <th className="py-3 text-right font-medium">Revenus</th>
                  <th className="py-3 text-right font-medium">Infractions</th>
                  <th className="py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStats.map((stat) => (
                  <tr key={stat.commune} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="py-3 font-medium">{stat.commune}</td>
                    <td className="py-3 text-right">{stat.panneaux}</td>
                    <td className="py-3 text-right">
                      {new Intl.NumberFormat('fr-CD', {
                        style: 'currency',
                        currency: 'CDF',
                        maximumFractionDigits: 0
                      }).format(stat.revenus)}
                    </td>
                    <td className="py-3 text-right">
                      <span className={stat.infractions > 15 ? 'text-destructive font-medium' : ''}>
                        {stat.infractions}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          setCommuneFilter(stat.commune)
                          toast.info(`Filtre applique`, {
                            description: `Affichage des statistiques pour ${stat.commune}`
                          })
                        }}
                      >
                        Voir details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
