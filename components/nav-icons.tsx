import {
  AlertTriangle,
  BarChart3,
  CreditCard,
  FileBarChart,
  FileText,
  History,
  LayoutDashboard,
  Map,
  Settings,
  TableProperties,
  type LucideIcon
} from 'lucide-react'
import type { Route } from '@/lib/profiles'

export const NAV_ICONS: Record<Route, LucideIcon> = {
  '/': LayoutDashboard,
  '/dossiers': FileText,
  '/cadastre': Map,
  '/inspections': AlertTriangle,
  '/paiements': CreditCard,
  '/grille-tarifaire': TableProperties,
  '/statistiques': BarChart3,
  '/rapports': FileBarChart,
  '/journal': History,
  '/parametres': Settings
}
