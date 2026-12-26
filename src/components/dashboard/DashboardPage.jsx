import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AppTopBar from '../shared/AppTopBar'
import MascotCompanion from '../mascot/MascotCompanion'
import PageVideoModal from '../shared/PageVideoModal'
import PatchNotesModal from '../shared/PatchNotesModal'
import LiveStreamBanner from '../shared/LiveStreamBanner'
import ThemedWeekCard from './ThemedWeekCard'
import courses from '../../data/courses.json'
import { COURSES_DATA, hasCourseData, getAllCourses } from '../../data/courseRegistry'
import { localizeCourseCatalog } from '../../data/courseCatalogTranslations'
import { localizeCategoryName } from '../../data/categoryTranslations'
import { useProgressStore } from '../../stores/useProgressStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useLevelStore, levelProgress } from '../../stores/useLevelStore'
import { useAchievementsStore } from '../../stores/useAchievementsStore'
import { getAllAchievements } from '../../data/achievementsRegistry'
import { useCourseContentStore } from '../../stores/useCourseContentStore'
import { useMascotStore } from '../../stores/useMascotStore'
import { MASCOTS } from '../../data/mascotRegistry'
import { useTasksStore } from '../../stores/useTasksStore'
import { useLiveClassStore } from '../../stores/useLiveClassStore'
import { useAnnouncementsStore } from '../../stores/useAnnouncementsStore'
import { PATCH_NOTES } from '../../data/patchNotesRegistry'
import { BUILD_INFO, RECENT_COMMITS } from '../../data/buildInfo'
import { useI18n } from '../../i18n'
import { buildRegions } from '../../utils/regions'
import { dueInfo } from '../../utils/taskDue'

// Course card (compact) — usado también por MainCategoryPage.jsx y
// SchoolPage.jsx vía `import { CourseCard } from './DashboardPage'`. Vive en
// su propio archivo (CourseCard.jsx); este re-export mantiene ese import
// funcionando sin tocar esos dos archivos.
export { default as CourseCard } from './CourseCard'

// ============================================================================
// Panel del alumno organizado como una escuela: un saludo con un solo botón y
// cuatro pestañas (Mi salón, Materias, Boleta, Tablón). Regla de la casa: cada
// dato aparece UNA sola vez; el detalle vive en su propia página.
// ============================================================================
const TABS = ['salon', 'materias', 'boleta', 'tablon']

const CARD = 'rounded-2xl border border-border bg-surface'
const ROW = 'flex items-center gap-4 px-5 py-4'
const ROW_LINK = `${ROW} transition-colors hover:bg-surface-hover`

function SectionTitle({ children, to, linkText }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-base font-bold text-text">{children}</h2>
      {to && <Link to={to} className="text-sm text-primary hover:underline">{linkText}</Link>}
    </div>
  )
}

// ── Mi salón: mis clases + mi agenda ────────────────────────────────────────
function Classroom({ myCourses, isSuggestion, progressByCourse, pendingTasks }) {
  const { t, lang } = useI18n()
  const classes = useLiveClassStore((s) => s.classes)
  const fetchClasses = useLiveClassStore((s) => s.fetchClasses)
  useEffect(() => { fetchClasses() }, [fetchClasses])

  const startOfToday = new Date().setHours(0, 0, 0, 0)
  // Por fecha, no por estado: una clase vieja que se quedó en "en_vivo" no es la próxima.
  const nextClass = classes.find((c) => c.status !== 'finalizada' && new Date(c.scheduled_at) >= startOfToday)
  const tasks = [...pendingTasks]
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))
    .slice(0, 3)

  return (
    <div className="space-y-8">
      <section>
        <SectionTitle to="/academias" linkText={t('dashboard.seeAllF')}>
          {t(isSuggestion ? 'dashboard.classroom.toStart' : 'dashboard.classroom.myClasses')}
        </SectionTitle>
        <ul className={`${CARD} divide-y divide-border overflow-hidden`}>
          {myCourses.map((raw) => {
            const course = localizeCourseCatalog(raw, lang)
            const pct = progressByCourse(course.id) ?? 0
            return (
              <li key={course.id}>
                <Link to={`/learn/${course.id}`} className={ROW_LINK}>
                  <span aria-hidden="true" className="text-2xl">{course.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-bold text-text">{course.title}</span>
                    <span className="block text-xs text-text-muted">{localizeCategoryName(course.category, lang)}</span>
                    {!isSuggestion && (
                      <span className="mt-2 block h-1.5 max-w-xs overflow-hidden rounded-full bg-surface-hover">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-primary">
                    {t(isSuggestion ? 'dashboard.empezar' : 'dashboard.continuar')}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <section>
        <SectionTitle to="/mis-tareas" linkText={t('dashboard.classroom.allTasks')}>
          {t('dashboard.classroom.agenda')}
        </SectionTitle>
        <ul className={`${CARD} divide-y divide-border overflow-hidden`}>
          {tasks.length === 0 && <li className={`${ROW} text-sm text-text-muted`}>{t('dashboard.summary.noPendingTasks')}</li>}
          {tasks.map((task) => {
            const due = dueInfo(task.due_date, task.status, t)
            return (
              <li key={task.id}>
                <Link to="/mis-tareas" className={ROW_LINK}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-text">{task.title}</span>
                    {due && <span className="block text-xs text-text-muted">{due.text}</span>}
                  </span>
                  <span className="shrink-0 text-sm text-text-muted">→</span>
                </Link>
              </li>
            )
          })}
          <li>
            <Link to="/horario" className={ROW_LINK}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-text">
                  {nextClass ? nextClass.title : t('dashboard.classroom.noClasses')}
                </span>
                <span className="block text-xs text-text-muted">
                  {nextClass
                    ? new Date(nextClass.scheduled_at).toLocaleString(t('taskDue.dateLocale'), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
                    : new Date().toLocaleDateString(t('taskDue.dateLocale'), { weekday: 'long', day: 'numeric', month: 'long' })}
                </span>
              </span>
              <span className="shrink-0 text-sm text-primary">{t('dashboard.classroom.calendar')}</span>
            </Link>
          </li>
        </ul>
      </section>
    </div>
  )
}

// ── Materias: las escuelas ──────────────────────────────────────────────────
function Subjects({ regions }) {
  const { t } = useI18n()
  return (
    <section>
      <SectionTitle to="/academias" linkText={t('dashboard.seeAllF')}>{t('dashboard.classroom.schools')}</SectionTitle>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {regions.map((r) => (
          <li key={r.key}>
            <Link to={r.to} className={`${CARD} ${ROW_LINK} h-full`}>
              <span aria-hidden="true" className="text-2xl">{r.icon}</span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-snug text-text">{r.title}</span>
                <span className="block text-xs text-text-muted">
                  {r.state === 'current'
                    ? t('dashboard.quest.regionInProgress')
                    : r.completed > 0 ? `${r.completed}/${r.total} ✓` : t('dashboard.quest.regionCourses', { count: r.total })}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

// ── Boleta: todo el avance, una sola vez ────────────────────────────────────
function ReportCard({ student, level, completed, inProgress, available, badges, total }) {
  const { t } = useI18n()
  const license = { full: t('dashboard.summary.licenseFull'), single: t('dashboard.summary.licenseSingle') }[student.licenseType]
  const rows = [
    ['dashboard.classroom.finished', t('dashboard.classroom.ofAvailable', { done: completed, total: available }), '/progreso'],
    ['dashboard.classroom.inProgress', inProgress, '/progreso'],
    ['dashboard.level', level.isMaxLevel
      ? `${level.level} · ${t('dashboard.summary.maxLevelReached')}`
      : `${level.level} · ${t('dashboard.summary.xpToLevelUp', { xp: level.xpForNextLevel - level.xpIntoLevel })}`, '/progreso'],
    ['dashboard.classroom.badges', `${badges} / ${total}`, '/logros'],
    ['dashboard.classroom.bySchool', t('dashboard.classroom.detail'), '/progreso'],
  ]
  return (
    <section>
      <SectionTitle>{t('dashboard.classroom.report')}</SectionTitle>
      <div className={`${CARD} divide-y divide-border overflow-hidden`}>
        <div className={ROW}>
          <span aria-hidden="true" className="text-3xl">{student.mascotEmoji}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-text">{student.name}</span>
            <span className="block text-xs text-text-muted">
              {t(student.role === 'admin' ? 'dashboard.summary.roleAdmin' : 'dashboard.summary.roleStudent')}
              {license ? ` · ${license}` : ''}
            </span>
          </span>
        </div>
        {rows.map(([label, value, to]) => (
          <Link key={label} to={to} className={ROW_LINK}>
            <span className="flex-1 text-sm font-semibold text-text">{t(label)}</span>
            <span className="text-right text-sm text-text-muted">{value}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

// ── Tablón: semana temática, anuncios y novedades ───────────────────────────
function NoticeBoard({ vrAllowed }) {
  const { t } = useI18n()
  const [historyOpen, setHistoryOpen] = useState(false)
  const announcements = useAnnouncementsStore((s) => s.announcements).filter((a) => !a.synthetic)
  const fetchAnnouncements = useAnnouncementsStore((s) => s.fetch)
  useEffect(() => { fetchAnnouncements() }, [fetchAnnouncements])

  // Sin git (algún checkout raro) caen las notas de versión curadas.
  const changes = RECENT_COMMITS.length > 0
    ? RECENT_COMMITS.slice(0, 5).map((c) => ({ meta: c.date, text: c.message }))
    : PATCH_NOTES[0].changes.slice(0, 4).map((c) => ({ meta: c.icon, text: c.text }))

  return (
    <div className="space-y-8">
      {historyOpen && <PatchNotesModal open force onClose={() => setHistoryOpen(false)} />}
      <ThemedWeekCard />

      {announcements.length > 0 && (
        <section>
          <SectionTitle to="/anuncios" linkText={t('dashboard.seeAnnouncements')}>{t('dashboard.announcements')}</SectionTitle>
          <ul className={`${CARD} divide-y divide-border overflow-hidden`}>
            {announcements.slice(0, 5).map((a, i) => (
              <li key={a.id ?? i}>
                <Link to="/anuncios" className={ROW_LINK}>
                  <span aria-hidden="true">{a.icon ?? '📌'}</span>
                  <span className="min-w-0 flex-1 text-sm text-text">{a.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-base font-bold text-text">
            {t('dashboard.classroom.news')}
            {RECENT_COMMITS.length > 0 && <span className="ml-2 text-xs font-normal text-text-muted">#{BUILD_INFO.number}</span>}
          </h2>
          <button type="button" onClick={() => setHistoryOpen(true)} className="text-sm text-primary hover:underline">
            {t('dashboard.history')}
          </button>
        </div>
        <ul className={`${CARD} divide-y divide-border`}>
          {changes.map((c, i) => (
            <li key={i} className="flex gap-3 px-5 py-3 text-xs">
              <span className="shrink-0 font-mono text-text-muted">{c.meta}</span>
              <span className="min-w-0 text-text">{c.text}</span>
            </li>
          ))}
        </ul>
        {vrAllowed && <Link to="/vr" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">{t('dashboard.goVR')}</Link>}
      </section>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { t, lang } = useI18n()
  const [params, setParams] = useSearchParams()
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : TABS[0]
  const progress = useProgressStore((s) => s.progress)
  const license  = useAuthStore((s) => s.license)
  const profile  = useAuthStore((s) => s.profile)
  const xp = useLevelStore((s) => s.xp)
  const unlocked = useAchievementsStore((s) => s.unlocked)
  const coursesLoaded = useCourseContentStore((s) => s.loaded)
  const selectedMascotId = useMascotStore((s) => s.selectedMascotId)
  const tasks = useTasksStore((s) => s.tasks)
  const fetchMyTasks = useTasksStore((s) => s.fetchMyTasks)

  useEffect(() => { fetchMyTasks() }, [fetchMyTasks])

  const progressByCourse = (courseId) => {
    if (!hasCourseData(courseId)) return null
    const total = COURSES_DATA[courseId].modules.length
    const done  = (progress[courseId]?.moduleProgress ?? []).filter((p) => p.completed).length
    return Math.round((done / total) * 100)
  }

  const completedCount = courses.filter((c) => progressByCourse(c.id) === 100).length
  const inProgress = courses.filter((c) => {
    const p = progressByCourse(c.id)
    return p !== null && p > 0 && p < 100
  })
  const available = courses.filter((c) => !c.locked)

  // Recalcula al terminar de cargar el store de cursos — mismo fix que ya
  // aplica AchievementsPanel.jsx: sin esto, si este efecto corre antes de
  // que Supabase responda, las medallas de curso quedan fuera para siempre.
  const allAchievements = useMemo(() => getAllAchievements(getAllCourses()), [coursesLoaded])

  const level = levelProgress(xp)
  const pendingTasks = tasks.filter((task) => task.status === 'pendiente')
  const name = profile?.display_name ?? t('dashboard.defaultStudent')
  const current = inProgress[0]

  return (
    <div className="flex min-h-screen flex-col bg-background text-text">
      <PageVideoModal pageKey="dashboard" />

      {/* Los anuncios de la franja animada viven aquí en la pestaña Tablón. */}
      <AppTopBar hideMarquee />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <header className={`${CARD} flex flex-wrap items-center gap-4 p-6`}>
          <span aria-hidden="true" className="text-4xl">🏫</span>
          <div className="min-w-0 flex-1 basis-52">
            <h1 className="text-xl font-bold text-text">{t('dashboard.greeting', { name })}</h1>
            <p className="mt-1 text-sm text-text-muted">
              {t('dashboard.classroom.summary', { level: level.level, classes: inProgress.length, tasks: pendingTasks.length })}
            </p>
          </div>
          <Link
            to={current ? `/learn/${current.id}` : '/academias'}
            className="w-full rounded-xl bg-primary px-5 py-3 text-center text-sm font-bold sm:w-auto text-background transition hover:opacity-90"
          >
            {t(current ? 'dashboard.classroom.enter' : 'dashboard.hero.ctaExplore')}
          </Link>
        </header>

        <div className="mt-3">
          <LiveStreamBanner />
        </div>

        <div role="tablist" className="mt-6 flex gap-3 overflow-x-auto sm:gap-6 overflow-y-hidden border-b border-border">
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setParams(key === TABS[0] ? {} : { tab: key }, { replace: true })}
              className={`-mb-px shrink-0 border-b-2 pb-3 text-[13px] transition-colors sm:text-sm ${
                tab === key ? 'border-primary font-bold text-text' : 'border-transparent text-text-muted hover:text-text'
              }`}
            >
              {t(`dashboard.classroom.tab.${key}`)}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="py-8">
          {tab === 'salon' && (
            <Classroom
              myCourses={inProgress.length > 0 ? inProgress : available.slice(0, 3)}
              isSuggestion={inProgress.length === 0}
              progressByCourse={progressByCourse}
              pendingTasks={pendingTasks}
            />
          )}
          {tab === 'materias' && <Subjects regions={buildRegions(courses, progressByCourse, lang)} />}
          {tab === 'boleta' && (
            <ReportCard
              student={{
                name,
                role: license?.role,
                licenseType: license?.type,
                mascotEmoji: MASCOTS.find((m) => m.id === selectedMascotId)?.icon ?? '👤',
              }}
              level={level}
              completed={completedCount}
              inProgress={inProgress.length}
              // "Disponibles" (no bloqueados), no el catálogo entero.
              available={available.length}
              badges={unlocked.length}
              total={allAchievements.length}
            />
          )}
          {tab === 'tablon' && <NoticeBoard vrAllowed={!['kids', 'seniors'].includes(profile?.age_profile)} />}
        </div>
      </main>

      <MascotCompanion />
    </div>
  )
}
