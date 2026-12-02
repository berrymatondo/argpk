'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

/**
 * Ouvre un formulaire lorsque l'URL contient `?nouveau=1`
 * (raccourcis de l'en-tête et de la palette de commandes), puis nettoie l'URL.
 */
export function useOpenOnParam(open: () => void, enabled = true) {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const done = useRef(false)

  useEffect(() => {
    if (done.current || !enabled || params.get('nouveau') !== '1') return
    done.current = true
    open()
    router.replace(pathname, { scroll: false })
  }, [params, enabled, open, router, pathname])
}
