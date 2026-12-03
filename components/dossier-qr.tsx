'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Copy, Download, ExternalLink, Printer, QrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { dossierPublicPath } from '@/lib/dossier-acces'

/**
 * QR code unique d'un dossier : il mène à la fiche publique `/d/<id>`,
 * dont le contenu s'adapte au profil de la personne qui le scanne.
 */
export function DossierQr({ id, numero }: { id: string; numero: string }) {
  const [url, setUrl] = useState('')
  const [image, setImage] = useState('')
  const [copie, setCopie] = useState(false)

  useEffect(() => {
    // Adresse publique de l'application (sinon celle de la page : à éviter en local, un téléphone ne joint pas « localhost »).
    const base = (process.env.NEXT_PUBLIC_APP_URL || window.location.origin).replace(/\/$/, '')
    const u = `${base}${dossierPublicPath(id)}`
    setUrl(u)
    QRCode.toDataURL(u, { margin: 1, width: 512, errorCorrectionLevel: 'M', color: { dark: '#0a3d1c', light: '#ffffff' } })
      .then(setImage)
      .catch(() => setImage(''))
  }, [id])

  const telecharger = () => {
    const a = document.createElement('a')
    a.href = image
    a.download = `QR-${numero}.png`
    a.click()
  }

  const imprimer = () => {
    const w = window.open('', '_blank', 'width=420,height=560')
    if (!w) return
    const n = numero.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
    w.document.write(`<!DOCTYPE html><html lang="fr"><head><title>QR ${n}</title>
      <style>body{font-family:system-ui,sans-serif;text-align:center;padding:24px;color:#0a3d1c}
      img{width:300px;height:300px}h1{font-size:20px;margin:12px 0 4px}p{margin:0;font-size:12px;color:#555}</style></head>
      <body><p>ARGPK 360 · Autorisation publicitaire</p><img src="${image}" alt="QR code"/>
      <h1>${n}</h1><p>Scannez pour vérifier ce dossier</p>
      <script>window.onload=()=>{window.print()}</script></body></html>`)
    w.document.close()
  }

  const copier = async () => {
    await navigator.clipboard.writeText(url)
    setCopie(true)
    setTimeout(() => setCopie(false), 1500)
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="flex h-36 w-36 shrink-0 items-center justify-center self-center rounded-lg border bg-white p-2">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={`QR code du dossier ${numero}`} className="h-full w-full" />
        ) : (
          <QrCode className="h-10 w-10 animate-pulse text-muted-foreground" />
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm">
          Code unique du dossier. Une fois scanné, il ouvre la fiche de vérification : le public voit le statut de
          l’autorisation, les agents voient le détail selon leur profil.
        </p>
        <p className="truncate font-mono text-xs text-muted-foreground" title={url}>{url}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={telecharger} disabled={!image}>
            <Download className="h-3.5 w-3.5" /> PNG
          </Button>
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={imprimer} disabled={!image}>
            <Printer className="h-3.5 w-3.5" /> Imprimer
          </Button>
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={copier} disabled={!url}>
            <Copy className="h-3.5 w-3.5" /> {copie ? 'Copié' : 'Copier le lien'}
          </Button>
          <Button type="button" variant="ghost" size="sm" className="gap-1.5" asChild>
            <a href={dossierPublicPath(id)} target="_blank" rel="noreferrer">
              <ExternalLink className="h-3.5 w-3.5" /> Ouvrir
            </a>
          </Button>
        </div>
      </div>
    </div>
  )
}
