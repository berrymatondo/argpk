// Capture des écrans réels de l'application (serveur de dev local).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch } from './cdp.mjs'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(DIR, 'shots')
fs.mkdirSync(OUT, { recursive: true })
const BASE = 'http://localhost:3000'

const SHOTS = [
  { name: 'profil', profile: null, url: '/profil', wait: 1500 },
  { name: 'dashboard', profile: 'direction', url: '/', wait: 2500 },
  { name: 'inspecteur', profile: 'inspecteur', url: '/', wait: 2500 },
  { name: 'dossiers', profile: 'admin', url: '/dossiers', wait: 2000 },
  { name: 'cadastre', profile: 'admin', url: '/cadastre', wait: 6000 },
  { name: 'paiements', profile: 'financier', url: '/paiements', wait: 2000 },
  { name: 'statistiques', profile: 'direction', url: '/statistiques', wait: 3000 },
  { name: 'rapports', profile: 'direction', url: '/rapports', wait: 2000 }
]

const b = await launch({ dir: DIR })
await b.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1.5, mobile: false })
for (const s of SHOTS) {
  await b.send('Network.clearBrowserCookies')
  if (s.profile) await b.send('Network.setCookie', { name: 'argpk_profil', value: s.profile, url: BASE })
  const loaded = b.waitEvent('Page.loadEventFired', 120000)
  await b.send('Page.navigate', { url: BASE + s.url })
  await loaded
  await b.sleep(s.wait)
  // Masque l'indicateur de développement de Next.js
  await b.send('Runtime.evaluate', { expression: "document.querySelectorAll('nextjs-portal').forEach(e => e.remove())" })
  await b.sleep(200)
  const { data } = await b.send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(OUT, `${s.name}.png`), Buffer.from(data, 'base64'))
  console.log('capturé', s.name)
}
await b.close()
