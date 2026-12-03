import { NextResponse, type NextRequest } from 'next/server'
import { PROFILE_COOKIE, canAccess, isProfileId, isPublicPath } from '@/lib/profiles'

/**
 * Redirections selon le profil choisi (mode sans authentification) :
 * - aucun profil → écran de choix du profil ;
 * - page non prévue pour le profil → tableau de bord avec un message.
 * Il s'agit d'une adaptation de l'interface, pas d'un contrôle de sécurité.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/profil' || isPublicPath(pathname)) return NextResponse.next()

  const value = request.cookies.get(PROFILE_COOKIE)?.value
  if (!isProfileId(value)) {
    const url = new URL('/profil', request.url)
    if (pathname !== '/') url.searchParams.set('suite', pathname)
    return NextResponse.redirect(url)
  }

  if (!canAccess(value, pathname)) {
    const url = new URL('/', request.url)
    url.searchParams.set('indisponible', pathname)
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  // Toutes les pages, sauf ressources statiques, images et API.
  matcher: ['/((?!_next/|api/|images/|favicon|icon|apple-icon|placeholder|.*\\.(?:png|jpg|jpeg|svg|ico|webp|txt|xml)$).*)']
}
