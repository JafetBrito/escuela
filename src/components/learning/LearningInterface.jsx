/**
 * ============================================================================
 * 🎓 INTERFAZ DE APRENDIZAJE PRINCIPAL (LearningInterface.jsx)
 * ============================================================================
 *
 * Componente orquestador: ensambla el video, la lección en texto, la
 * actividad (quiz/terminal/juego), los recursos, los comentarios, el índice
 * de clases y la mascota 3D en una sola vista.
 *
 * Las clases de video/texto usan LessonStage.jsx (estilo Platzi): video grande
 * y, al lado, lección, quiz, comentarios y recursos en pestañas.
 *
 * El índice de clases (antes una columna fija a la derecha, ocupando espacio
 * todo el tiempo) ahora es un panel deslizable — se abre con un botón, no
 * estorba por defecto.
 *
 * El módulo activo vive en la URL (/learn/:courseId/clase/:moduleId), no
 * solo en el store — cambiar de clase es una navegación real (se siente como
 * "avanzar"), con una animación de entrada (.module-enter, index.css).
 * ============================================================================
 */

import { useEffect, useRef, useState } from 'react'
import { useParams, Navigate, Link, useNavigate } from 'react-router-dom'
import { getCourseData, hasCourseData } from '../../data/courseRegistry'
import TopBar from './TopBar'
import ModuleList from './ModuleList'
import ModuleResources from './ModuleResources'
import CommentsPanel from './CommentsPanel'
import ModuleSlideshow from './ModuleSlideshow'
import ModuleAudioPlayer from './ModuleAudioPlayer'
import ModuleEmbed from './ModuleEmbed'
import ModuleQuiz from './ModuleQuiz'
import LessonStage from './LessonStage'
import LessonReflectionBox from './LessonReflectionBox'
import MascotCompanion from '../mascot/MascotCompanion'
import WelcomeModal from '../onboarding/WelcomeModal'
import AppTopBar from '../shared/AppTopBar'
import { useProgressStore, EMPTY_ARRAY } from '../../stores/useProgressStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useChatStore } from '../../stores/useChatStore'
import { useI18n } from '../../i18n'

// ── VR module launcher card ───────────────────────────────────────────────────
function VrModuleLauncher({ module: mod }) {
  const navigate = useNavigate()
  const { t } = useI18n()
  return (
    <div
      className="flex flex-col items-center justify-center gap-5 rounded-2xl p-8 text-center"
      style={{
        background: 'linear-gradient(160deg, #1a0f2e 0%, #0c0814 100%)',
        border: '1px solid rgba(124,58,237,0.4)',
        minHeight: '340px',
      }}
    >
      <div className="text-6xl">🏛️</div>
      <div>
        <p className="text-xl font-black text-white">{mod.vrWorldName ?? mod.title}</p>
        <p className="mt-1 text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>{mod.description}</p>
      </div>
      <button
        type="button"
        onClick={() => navigate(mod.vrRoute)}
        className="rounded-2xl px-8 py-3 text-base font-black transition-all hover:scale-105 active:scale-95"
        style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)', color: '#fff', boxShadow: '0 0 20px rgba(124,58,237,0.4)' }}
      >
        {t('learning.enterVrWorld')}
      </button>
      <p className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>
        {t('learning.vrWillOpen')}
      </p>
    </div>
  )
}

export default function LearningInterface() {
  // --- 1. LECTURA DE URL Y RUTAS ---
  const { courseId, moduleId } = useParams()
  const navigate = useNavigate()
  const { t, lang }  = useI18n()

  // --- 2. ESTADOS GLOBALES (Zustand) ---
  const hasAccessToCourse = useAuthStore((s) => s.hasAccessToCourse)
  const setSelectedModule = useProgressStore((s) => s.setSelectedModule)
  const moduleProgress = useProgressStore((s) => s.progress[courseId]?.moduleProgress ?? EMPTY_ARRAY)
  const isModuleUnlocked = useProgressStore((s) => s.isModuleUnlocked)
  const startNewChat = useChatStore((s) => s.startNewChat)
  const ageProfile = useAuthStore((s) => s.profile?.age_profile)

  // --- 3. REFERENCIAS Y ESTADO LOCAL ---
  const prevModuleIdRef = useRef(null)
  // Panel de clases: antes era una columna fija, ocupando espacio todo el
  // tiempo — ahora es un panel deslizable, CERRADO por defecto (móvil y
  // escritorio por igual) — pedido explícito: "que no necesariamente tenga
  // que estar todo el tiempo". Se abre con el botón 📚 cuando se necesita.
  const [moduleListOpen, setModuleListOpen] = useState(false)

  // --- 4. DERIVACIÓN DE DATOS (Obteniendo el curso actual) ---
  const courseData = hasCourseData(courseId) ? getCourseData(courseId, lang) : null

  // moduleId de la URL siempre llega como string — los cursos nuevos usan
  // ids numéricos (1, 2, 3…) pero la mayoría de los cursos existentes usan
  // ids de texto ("ana-01", "paux-01"...). Antes esto forzaba
  // Number(moduleId), que da NaN para cualquier id de texto — el módulo
  // nunca se encontraba y el guard de más abajo mandaba de vuelta al mapa
  // del curso en cada clic, sin importar que el módulo sí existiera (bug
  // real: cualquier curso con ids de texto era imposible de recorrer).
  // Comparar por String(m.id) funciona para ambos tipos de id a la vez.
  const currentModule = courseData
    ? courseData.modules.find((m) => String(m.id) === moduleId) ?? courseData.modules[0]
    : null

  useEffect(() => {
    if (courseId && currentModule) setSelectedModule(courseId, currentModule.id)
  }, [courseId, currentModule, setSelectedModule])

  // --- 5. LÓGICA DE NEGOCIO: GESTIÓN DEL CHAT 🧠 ---
  useEffect(() => {
    if (!courseData || !currentModule) return
    if (prevModuleIdRef.current === null) {
      prevModuleIdRef.current = currentModule.id
      return
    }
    if (prevModuleIdRef.current !== currentModule.id) {
      const prevModule = courseData.modules.find((m) => m.id === prevModuleIdRef.current)
      startNewChat(prevModule ? `${courseData.title} · ${prevModule.title}` : undefined)
      prevModuleIdRef.current = currentModule.id
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [currentModule, courseData, startNewChat])

  // --- 6. PROTECCIÓN DE RUTAS ---
  if (!courseData) {
    return <Navigate to="/dashboard" replace />
  }
  if (!currentModule || !isModuleUnlocked(courseId, currentModule.id)) {
    return <Navigate to={`/learn/${courseId}`} replace />
  }

  // --- 7. CÁLCULOS UI ---
  const progressPct = Math.round(
    (moduleProgress.filter((p) => p.completed).length / courseData.modules.length) * 100,
  )

  // --- 8. NAVEGACIÓN ENTRE CLASES ---
  const sortedModules = [...courseData.modules].sort((a, b) => a.order - b.order)
  const posInOrder = sortedModules.findIndex((m) => m.id === currentModule.id)
  const prevModule = posInOrder > 0 ? sortedModules[posInOrder - 1] : null
  const nextModuleCandidate = posInOrder >= 0 && posInOrder < sortedModules.length - 1 ? sortedModules[posInOrder + 1] : null
  const nextModule = nextModuleCandidate && isModuleUnlocked(courseId, nextModuleCandidate.id) ? nextModuleCandidate : null

  const goNext = () => {
    if (nextModule) navigate(`/learn/${courseId}/clase/${nextModule.id}`)
    else navigate(`/learn/${courseId}`)
  }

  // --- 9. CLASES DE VIDEO/TEXTO ---
  // vr/slideshow/audio/embed son piezas autocontenidas y siguen en una columna.
  // Módulos sin `type` (cursos viejos como course-001) son de video/texto.
  const isStage = !currentModule.type || currentModule.type === 'text' || currentModule.type === 'video'
  // Modo cine (oscuro) en la clase, salvo perfiles de edad con tema forzado.
  const theater = isStage && !['kids', 'seniors'].includes(ageProfile)

  // --- 10. RENDERIZADO DEL LAYOUT ---
  return (
    <div className={`flex min-h-screen flex-col bg-background text-text ${theater ? 'lesson-theater' : ''}`}>
        <AppTopBar variant="course" backTo={`/learn/${courseId}`} backLabel={lang === 'es' ? '🗺️ Mapa del curso' : '🗺️ Course map'} />
        {!isStage && (
          <TopBar courseTitle={courseData.title} moduleTitle={currentModule.title} progressPct={progressPct} />
        )}

        {!hasAccessToCourse(courseId) && (
          <Link
            to="/unlock"
            className="mx-4 mt-4 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/20"
          >
            {t('learning.paywallBanner')}
          </Link>
        )}

        {isStage ? (
          <div className="flex-1 pb-24 lg:pb-0">
            <LessonStage
              key={currentModule.id}
              module={currentModule}
              courseId={courseId}
              courseTitle={courseData.title}
              progressPct={progressPct}
              prevModule={prevModule}
              nextModule={nextModule}
              onPrev={() => navigate(`/learn/${courseId}/clase/${prevModule.id}`)}
              onNext={goNext}
              onOpenList={() => setModuleListOpen(true)}
              extra={
                <LessonReflectionBox
                  courseId={courseId}
                  moduleId={currentModule.id}
                  teacherId={courseData.teacher_id}
                  teacherName={courseData.teacher?.display_name}
                />
              }
            />
          </div>
        ) : (
        <div className="relative flex-1 p-4 pb-24">
          <div className="mx-auto mb-3 flex max-w-3xl items-center justify-between gap-2">
            {prevModule ? (
              <button
                type="button"
                onClick={() => navigate(`/learn/${courseId}/clase/${prevModule.id}`)}
                className="flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
              >
                ← <span className="truncate">{prevModule.title}</span>
              </button>
            ) : <span />}
            <button
              type="button"
              onClick={() => setModuleListOpen(true)}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-bold text-text transition-colors hover:border-primary/40"
            >
              📚 {t('learning.modules')}
            </button>
          </div>

          <div className="mx-auto flex min-w-0 max-w-3xl flex-col gap-4">
              <div key={currentModule.id} className="module-enter flex flex-col gap-4">
                {currentModule.type === 'vr' ? (
                  <VrModuleLauncher module={currentModule} />
                ) : currentModule.type === 'slideshow' ? (
                  <ModuleSlideshow images={currentModule.images} className="w-full" />
                ) : currentModule.type === 'audio' ? (
                  <ModuleAudioPlayer src={currentModule.audioSrc} title={currentModule.title} className="w-full" />
                ) : currentModule.type === 'embed' ? (
                  <ModuleEmbed html={currentModule.embedHtml} className="w-full" />
                ) : null}

                {currentModule.quiz && (
                  <div className="rounded-2xl border border-border bg-surface p-4">
                    <p className="mb-3 text-xs font-black uppercase tracking-widest text-text-muted">🧩 Quiz de esta clase</p>
                    <ModuleQuiz courseId={courseId} module={currentModule} />
                  </div>
                )}
                <ModuleResources module={currentModule} className="min-h-[120px]" />
                <CommentsPanel courseId={courseId} moduleId={currentModule.id} />

                <LessonReflectionBox
                  courseId={courseId}
                  moduleId={currentModule.id}
                  teacherId={courseData.teacher_id}
                  teacherName={courseData.teacher?.display_name}
                />

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={goNext}
                    className="rounded-xl bg-primary px-5 py-2 text-sm font-bold text-background transition-transform hover:scale-105 active:scale-95"
                  >
                    {nextModule ? `Siguiente clase: ${nextModule.title} →` : '🗺️ Volver al mapa'}
                  </button>
                </div>
              </div>
          </div>
        </div>
        )}

        {/* Panel deslizable del índice de clases — overlay, no empuja el
            contenido. Fondo oscuro capturando clics para cerrar. */}
        {moduleListOpen && (
          <div className="fixed inset-0 z-40 flex justify-end bg-black/50" onClick={() => setModuleListOpen(false)}>
            <div
              className="module-enter h-full w-[85vw] max-w-sm overflow-y-auto bg-background p-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <p className="text-sm font-bold text-text">{t('learning.modules')}</p>
                <button
                  type="button"
                  onClick={() => setModuleListOpen(false)}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-text-muted hover:bg-surface-hover hover:text-text"
                  aria-label="Cerrar"
                >
                  ✕
                </button>
              </div>
              <ModuleList courseId={courseId} className="border-0 bg-transparent p-0" />
            </div>
          </div>
        )}

        <MascotCompanion courseId={courseId} module={currentModule} />
        <WelcomeModal courseId={courseId} />
    </div>
  )
}
