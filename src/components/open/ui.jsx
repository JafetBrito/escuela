import { PROJECT, repoLink } from '../../config/project'
import { L } from './L'

const CHIPS = {
  ok: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300',
  dev: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
  plan: 'border-sky-400/40 bg-sky-400/10 text-sky-300',
}

export function StatusChip({ kind = 'ok', children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${CHIPS[kind]}`}>
      {children}
    </span>
  )
}

export function Section({ id, className = '', children }) {
  return (
    <section id={id} className={`mx-auto max-w-6xl scroll-mt-24 px-6 py-14 md:px-12 md:py-20 ${className}`}>
      {children}
    </section>
  )
}

export function SectionTitle({ eyebrow, title, subtitle, align = 'center' }) {
  return (
    <div className={`mb-10 max-w-3xl ${align === 'center' ? 'mx-auto text-center' : ''}`}>
      {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-primary">{eyebrow}</p>}
      <h2 className="text-3xl font-extrabold leading-tight md:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 text-base text-text-muted md:text-lg">{subtitle}</p>}
    </div>
  )
}

export function PageHero({ eyebrow, title, subtitle, children }) {
  return (
    <header className="relative isolate overflow-hidden border-b border-border/60">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 left-1/2 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -right-10 bottom-0 h-64 w-64 rounded-full bg-[#34d399]/10 blur-3xl" />
      </div>
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 px-6 py-16 text-center md:py-24">
        {eyebrow && (
          <span className="rounded-full border border-primary/30 bg-primary/10 px-4 py-1 text-sm font-semibold text-primary">{eyebrow}</span>
        )}
        <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">{title}</h1>
        {subtitle && <p className="max-w-2xl text-lg text-text-muted">{subtitle}</p>}
        {children}
      </div>
    </header>
  )
}

const BTN = {
  primary: 'bg-primary text-background hover:bg-primary-hover',
  secondary: 'border border-border bg-surface text-text hover:bg-surface-hover',
}

// Botón hacia el repositorio. Si el repo aún no es público, no es un enlace roto:
// se muestra apagado con "se abre pronto".
export function RepoButton({ path = '', variant = 'secondary', className = '', children }) {
  const base = `inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-semibold transition-colors ${BTN[variant]} ${className}`
  if (PROJECT.repoPublic) {
    return (
      <a href={repoLink(path)} target="_blank" rel="noopener noreferrer" className={base}>
        {children}
      </a>
    )
  }
  return (
    <span
      aria-disabled="true"
      title={L('El repositorio se hará público en breve', 'The repository goes public soon', 'Le dépôt devient public bientôt')}
      className={`${base} cursor-not-allowed opacity-60`}
    >
      {children} · {L('se abre pronto', 'opening soon', 'bientôt')}
    </span>
  )
}

export function Card({ icon, title, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-primary/40 ${className}`}>
      {icon && <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-2xl">{icon}</span>}
      {title && <h3 className="text-lg font-bold">{title}</h3>}
      <div className="text-sm text-text-muted">{children}</div>
    </div>
  )
}
