'use client'

import { useEffect, useRef, useState } from 'react'
import type { Map as LeafletMap, LayerGroup } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Card } from '@/components/ui/card'
import type { Panneau } from '@/lib/types'

interface CadastreMapProps {
  panneaux: Panneau[]
  onSelect: (panneau: Panneau) => void
  selectedId?: string
}

const statusColors = {
  actif: '#22c55e',
  expire: '#f59e0b',
  illegal: '#ef4444'
}

const statusLabels = {
  actif: 'Actif',
  expire: 'Expire',
  illegal: 'Illegal'
}

// Centre de Kinshasa
const DEFAULT_CENTER: [number, number] = [-4.325, 15.305]

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

export function CadastreMap({ panneaux, onSelect, selectedId }: CadastreMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markersRef = useRef<LayerGroup | null>(null)
  const leafletRef = useRef<typeof import('leaflet') | null>(null)
  const [ready, setReady] = useState(false)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  // Création de la carte (une seule fois). Leaflet utilise `window`,
  // donc on l'importe uniquement côté navigateur.
  useEffect(() => {
    let cancelled = false

    import('leaflet').then((L) => {
      if (cancelled || !containerRef.current || mapRef.current) return
      leafletRef.current = L

      const map = L.map(containerRef.current).setView(DEFAULT_CENTER, 13)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(map)

      mapRef.current = map
      markersRef.current = L.layerGroup().addTo(map)
      setReady(true)
    })

    return () => {
      cancelled = true
      mapRef.current?.remove()
      mapRef.current = null
      markersRef.current = null
      setReady(false)
    }
  }, [])

  // Mise à jour des marqueurs
  useEffect(() => {
    const L = leafletRef.current
    const map = mapRef.current
    const layer = markersRef.current
    if (!ready || !L || !map || !layer) return

    layer.clearLayers()
    const points: [number, number][] = []

    panneaux.forEach((panneau) => {
      if (panneau.latitude == null || panneau.longitude == null) return
      const position: [number, number] = [panneau.latitude, panneau.longitude]
      points.push(position)
      const selected = panneau.id === selectedId

      L.circleMarker(position, {
        radius: selected ? 12 : 9,
        color: '#ffffff',
        weight: 3,
        fillColor: statusColors[panneau.status],
        fillOpacity: 1
      })
        .bindTooltip(
          `<strong>${escapeHtml(panneau.localisation)}</strong><br/>${escapeHtml(panneau.commune)} · ${statusLabels[panneau.status]}`
        )
        .on('click', () => onSelectRef.current(panneau))
        .addTo(layer)
    })

    const selected = panneaux.find((p) => p.id === selectedId)
    if (selected) {
      map.flyTo([selected.latitude, selected.longitude], Math.max(map.getZoom(), 15))
    } else if (points.length > 0) {
      map.fitBounds(points, { padding: [40, 40], maxZoom: 15 })
    }
  }, [ready, panneaux, selectedId])

  return (
    <Card className="overflow-hidden">
      <div ref={containerRef} className="h-[300px] sm:h-[400px] lg:h-[500px] w-full bg-muted z-0" />
      <div className="flex items-center gap-3 sm:gap-6 border-t bg-card p-2 sm:p-3 flex-wrap">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-primary" />
          <span className="text-[10px] sm:text-xs">Actif</span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-amber-500" />
          <span className="text-[10px] sm:text-xs">Expire</span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-destructive" />
          <span className="text-[10px] sm:text-xs">Illegal</span>
        </div>
      </div>
    </Card>
  )
}
