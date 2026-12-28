'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { paths, idForPath } from '../lib/pages'
import Shell from '../components/Shell'

export default function Navigation({ children }) {
  const pathname = usePathname()
  const router = useRouter()
  useEffect(() => {
    function legacyHash() {
      const id = location.hash.slice(1)
      if (location.pathname === '/' && Object.hasOwn(paths, id)) router.replace(paths[id])
    }
    legacyHash()
    window.addEventListener('hashchange', legacyHash)
    return () => window.removeEventListener('hashchange', legacyHash)
  }, [router, pathname])
  return (
    <Shell current={idForPath[pathname] || 'Button'} Link={Link} paths={paths}>
      {children}
    </Shell>
  )
}
