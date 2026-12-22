import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import Button from '../shared/Button'
import Logo from '../shared/Logo'
import { useAuthStore } from '../../stores/useAuthStore'
import { isSupabaseConfigured } from '../../services/supabase/client'
import { useI18n, SUPPORTED_LANGUAGES, LANGUAGE_NAMES } from '../../i18n'
import { PROJECT } from '../../config/project'
import { L } from './L'

const NAV = () => [
  { to: '/proyecto', label: L('El proyecto', 'The project', 'Le projet') },
  { to: '/demo', label: L('Probar demo', 'Try the demo', 'Essayer la démo') },
  { to: '/descargar', label: L('Descargar', 'Download', 'Télécharger') },
  { to: '/colaborar', label: L('Colaborar', 'Contribute', 'Contribuer') },
]

// Marco común de las páginas que ve cualquiera, sin cuenta: encabezado con
// navegación + entrar/registrarse, y pie con licencia y enlaces.
export default function PublicLayout({ children, banner = null }) {
  const { t, lang, setLang } = useI18n()
  const navigate = useNavigate()
  const session = useAuthStore((s) => s.session)
  const isUnlocked = useAuthStore((s) => s.isUnlocked)
  const signOut = useAuthStore((s) => s.signOut)
  const loggedIn = isSupabaseConfigured() ? Boolean(session) : isUnlocked
  const [open, setOpen] = useState(false)
  const nav = NAV()

  const linkCls = ({ isActive }) =>
    `whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold transition-colors ${isActive ? 'text-primary' : 'text-text-muted hover:text-text'}`

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-text">
      {banner}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-12">
          <Link to="/" className="flex items-center gap-1.5" onClick={() => setOpen(false)}>
            <Logo className="text-lg sm:text-xl" />
            <span aria-hidden="true">🐱</span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Principal">
            {nav.map((n) => <NavLink key={n.to} to={n.to} className={linkCls}>{n.label}</NavLink>)}
          </nav>

          <div className="flex items-center gap-2">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              aria-label="Idioma"
              className="w-[78px] truncate rounded-md border border-border/60 bg-surface px-1.5 py-1 text-xs text-text outline-none focus:border-primary sm:w-auto"
            >
              {SUPPORTED_LANGUAGES.map((code) => (
                <option key={code} value={code}>{LANGUAGE_NAMES[code] ?? code}</option>
              ))}
            </select>
            {loggedIn ? (
              <>
                <Link to="/dashboard"><Button variant="ghost" className="px-3 py-2 text-sm">{t('landing.header.dashboard')}</Button></Link>
                <Button className="hidden px-3 py-2 text-sm sm:inline-flex" onClick={async () => { await signOut(); navigate('/') }}>
                  {t('landing.header.signOut')}
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" className="hidden whitespace-nowrap sm:block"><Button variant="ghost" className="px-3 py-2 text-sm">{t('landing.header.signIn')}</Button></Link>
                <Link to="/crear-cuenta"><Button className="whitespace-nowrap px-3 py-2 text-sm">{t('landing.header.signUp')}</Button></Link>
              </>
            )}
            <button
              type="button"
              className="rounded-md border border-border/60 px-2.5 py-1.5 text-lg leading-none lg:hidden"
              aria-label="Menú"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? '✕' : '☰'}
            </button>
          </div>
        </div>
        {open && (
          <nav className="flex flex-col border-t border-border/60 px-4 py-2 lg:hidden" aria-label="Principal móvil">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} className={linkCls} onClick={() => setOpen(false)}>{n.label}</NavLink>
            ))}
            {!loggedIn && (
              <Link to="/login" className={linkCls({ isActive: false })} onClick={() => setOpen(false)}>{t('landing.header.signIn')}</Link>
            )}
          </nav>
        )}
      </header>

      <main>{children}</main>

      <footer className="border-t border-border bg-surface/40">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 text-sm md:grid-cols-4 md:px-12">
          <div className="md:col-span-2">
            <Logo className="text-lg" />
            <p className="mt-3 max-w-sm text-text-muted">
              {L(
                'Una escuela libre y de código abierto. Aprender no debería depender de cuánto puedas pagar.',
                'A free, open-source school. Learning should not depend on what you can afford.',
                'Une école libre et open source. Apprendre ne devrait pas dépendre de ce que vous pouvez payer.',
              )}
            </p>
            <p className="mt-3 text-xs text-text-muted">
              {L('Código bajo licencia', 'Code licensed under', 'Code sous licence')} <span className="font-semibold text-text">{PROJECT.license}</span>
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="font-bold">{L('Explora', 'Explore', 'Explorer')}</p>
            {nav.map((n) => <Link key={n.to} to={n.to} className="text-text-muted hover:text-text">{n.label}</Link>)}
          </div>
          <div className="flex flex-col gap-2">
            <p className="font-bold">{L('Cuenta', 'Account', 'Compte')}</p>
            <Link to="/crear-cuenta" className="text-text-muted hover:text-text">{L('Crear cuenta gratis', 'Create a free account', 'Créer un compte gratuit')}</Link>
            <Link to="/login" className="text-text-muted hover:text-text">{L('Iniciar sesión', 'Log in', 'Se connecter')}</Link>
            <Link to="/privacidad" className="text-text-muted hover:text-text">{L('Aviso de Privacidad', 'Privacy Notice', 'Confidentialité')}</Link>
            <Link to="/terminos" className="text-text-muted hover:text-text">{L('Términos de Uso', 'Terms of Use', "Conditions d'utilisation")}</Link>
          </div>
        </div>
        <p className="border-t border-border px-6 py-4 text-center text-xs text-text-muted">
          © {new Date().getFullYear()} Oliver Academy · {L('Hecho por Jafet Brito y la comunidad', 'Made by Jafet Brito and the community', 'Créé par Jafet Brito et la communauté')}
        </p>
      </footer>
    </div>
  )
}
