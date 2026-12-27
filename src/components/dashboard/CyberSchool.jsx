// Contenido de /escuela/ciberseguridad, al estilo TryHackMe: tu estado, por dónde
// seguir, la ruta y las "salas" con filtros. Todos los números salen de los
// stores (nivel, racha, progreso); no hay cifras de adorno. SchoolPage.jsx pone
// la barra de arriba y, al lado, a Oliver con su chat.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { COURSES_DATA } from '../../data/courseRegistry'
import { localizeCourseCatalog } from '../../data/courseCatalogTranslations'
import { localizeCategoryName } from '../../data/categoryTranslations'
import { useLevelStore, levelProgress } from '../../stores/useLevelStore'
import { useDailyRewardsStore } from '../../stores/useDailyRewardsStore'
import { useI18n, tr } from '../../i18n'

// Orden sugerido para aprender; los que no estén aquí salen solo en las salas.
const RUTA = ['course-ciberseguridad-basica', 'course-phishing-2d', 'course-security-plus', 'course-ethical-hacking']

const NIVELES = { principiante: 1, intermedio: 2, avanzado: 3 }

const CARD = 'rounded-xl border border-border bg-surface'
const BTN = 'rounded-lg bg-primary px-4 py-2 text-sm font-black text-background transition hover:bg-primary-hover'

function Stat({ icon, value, label, children }) {
  return (
    <div className={`${CARD} min-w-0 flex-1 px-4 py-3`}>
      <p className="text-lg font-black text-text">{icon} {value}</p>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">{label}</p>
      {children}
    </div>
  )
}

function Bar({ pct, className = '' }) {
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-surface-hover ${className}`}>
      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
    </div>
  )
}

function Room({ course, pct, owned, onClick }) {
  const { t } = useI18n()
  const level = NIVELES[course.difficulty]
  const lessons = COURSES_DATA[course.id]?.modules?.length
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={course.locked}
      className={`${CARD} group flex flex-col overflow-hidden text-left transition ${
        course.locked ? 'cursor-default opacity-50' : 'hover:-translate-y-1 hover:border-primary'
      }`}
    >
      <div className="flex h-24 items-center justify-center text-5xl" style={{ background: `linear-gradient(135deg, ${course.color}55, #0b111c)` }}>
        {course.locked ? '🔒' : course.icon}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-sm font-bold leading-tight text-text">{course.title}</p>
        <p className="line-clamp-2 text-xs text-text-muted">{course.description}</p>
        <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] font-semibold text-text-muted">
          {level && (
            <span className="flex items-center gap-1">
              <span className="tracking-tighter text-primary">{'▮'.repeat(level)}<span className="opacity-25">{'▮'.repeat(3 - level)}</span></span>
              {t(`common.difficulty.${course.difficulty}`)}
            </span>
          )}
          {course.gameRoute ? <span>🎮 {tr('Juego', 'Game')}</span> : lessons > 0 && <span>📖 {lessons} {tr('lecciones', 'lessons')}</span>}
        </p>
        {pct > 0 && (
          <div className="flex items-center gap-2">
            <Bar pct={pct} className="flex-1" />
            <span className="text-[11px] text-text-muted">{pct}%</span>
          </div>
        )}
        <span className={`mt-1 rounded-lg py-1.5 text-center text-xs font-black ${course.locked ? 'bg-surface-hover text-text-muted' : 'bg-primary text-background'}`}>
          {course.locked ? tr('Próximamente', 'Coming soon') : !owned ? t('dashboard.probarGratis') : pct ? t('dashboard.continuar') : tr('Entrar a la sala', 'Join room')}
        </span>
      </div>
    </button>
  )
}

export default function CyberSchool({ courses, progressByCourse, hasAccess, onSelect }) {
  const { lang } = useI18n()
  const xp = useLevelStore((s) => s.xp)
  const streak = useDailyRewardsStore((s) => s.streak)
  const [filter, setFilter] = useState(null)

  const rooms = courses.map((c) => ({ ...localizeCourseCatalog(c, lang), pct: progressByCourse(c.id) ?? 0 }))
  const open = rooms.filter((c) => !c.locked)
  const path = RUTA.map((id) => rooms.find((c) => c.id === id)).filter(Boolean)
  const next = open.find((c) => c.pct > 0 && c.pct < 100) ?? path.find((c) => !c.locked && c.pct < 100) ?? open[0]
  const groups = [...new Set(rooms.map((c) => c.subcategory).filter(Boolean))]
  const shown = rooms.filter((c) => !filter || c.subcategory === filter)
  const { level, xpIntoLevel, xpForNextLevel } = levelProgress(xp)

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-primary">~/oliver-academy/ciberseguridad</p>
      <h1 className="mt-1 text-2xl font-black text-text sm:text-3xl">{tr('Academia de Ciberseguridad', 'Cybersecurity Academy')}</h1>
      <p className="mt-1 text-sm text-text-muted">
        {tr('Hacking ético, defensa y análisis de amenazas, sala por sala.', 'Ethical hacking, defense and threat analysis, room by room.')}
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        <Stat icon="⚡" value={`${tr('Nivel', 'Level')} ${level}`} label={`${xpIntoLevel} / ${xpForNextLevel} XP`}>
          <Bar pct={(xpIntoLevel / xpForNextLevel) * 100} className="mt-2" />
        </Stat>
        <Stat icon="🔥" value={streak} label={tr('Días de racha', 'Day streak')} />
        <Stat icon="🚩" value={`${open.filter((c) => c.pct === 100).length} / ${open.length}`} label={tr('Salas completadas', 'Rooms completed')} />
      </div>

      {next && (
        <div className={`${CARD} mt-4 flex flex-wrap items-center gap-4 border-l-4 border-l-primary p-4`}>
          <span className="text-4xl">{next.icon}</span>
          <div className="min-w-0 flex-1 basis-48">
            <p className="text-[11px] font-bold uppercase tracking-wide text-primary">
              {next.pct ? tr('Sigue donde te quedaste', 'Pick up where you left off') : tr('Empieza por aquí', 'Start here')}
            </p>
            <p className="font-bold text-text">{next.title}</p>
            {next.pct > 0 && <Bar pct={next.pct} className="mt-2 max-w-xs" />}
          </div>
          <button type="button" onClick={() => onSelect(next)} className={BTN}>
            {next.pct ? tr('Continuar', 'Continue') : tr('Empezar', 'Start')} →
          </button>
        </div>
      )}

      <h2 className="mb-3 mt-8 text-sm font-bold uppercase tracking-wider text-text-muted">{tr('Tu ruta de aprendizaje', 'Your learning path')}</h2>
      <ol className={`${CARD} grid gap-1 p-3 sm:grid-cols-4`}>
        {path.map((c, i) => (
          <li key={c.id} className="relative">
            <button
              type="button"
              onClick={() => onSelect(c)}
              disabled={c.locked}
              className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition enabled:hover:bg-surface-hover disabled:opacity-50 sm:flex-col sm:text-center"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-sm font-black ${
                c.pct === 100 ? 'border-primary bg-primary text-background' : c.pct > 0 ? 'border-primary text-primary' : 'border-border text-text-muted'
              }`}>
                {c.pct === 100 ? '✓' : c.locked ? '🔒' : i + 1}
              </span>
              <span className="text-xs font-semibold leading-tight text-text">{c.title}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mb-3 mt-8 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-sm font-bold uppercase tracking-wider text-text-muted">{tr('Salas', 'Rooms')}</h2>
        {[null, ...groups].map((g) => (
          <button
            key={g ?? 'todas'}
            type="button"
            onClick={() => setFilter(g)}
            aria-pressed={filter === g}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              filter === g ? 'bg-primary text-background' : 'border border-border text-text-muted hover:text-text'
            }`}
          >
            {g ? localizeCategoryName(g, lang) : tr('Todas', 'All')}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((c) => (
          <Room key={c.id} course={c} pct={c.pct} owned={hasAccess(c.id)} onClick={() => onSelect(c)} />
        ))}
      </div>

      <Link
        to="/salon-de-la-fama-hacker"
        className={`${CARD} mt-6 flex items-center gap-4 p-4 transition hover:border-amber-300/60`}
      >
        <span className="text-3xl">🏆</span>
        <span className="min-w-0 flex-1">
          <span className="block font-black text-amber-200">{tr('Salón de la Fama Hacker', 'Hacker Hall of Fame')}</span>
          <span className="block text-xs text-text-muted">{tr('Nuevo: Ken Thompson', 'New: Ken Thompson')}</span>
        </span>
        <span className="text-text-muted">→</span>
      </Link>
    </div>
  )
}
