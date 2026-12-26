import { useState } from 'react'
import VideoPlayer from '../video/VideoPlayer'
import VerticalVideo from '../video/VerticalVideo'
import TextLesson from './TextLesson'
import ModuleQuiz from './ModuleQuiz'
import ModuleResources from './ModuleResources'
import CommentsPanel from './CommentsPanel'
import GitTerminalSim from './GitTerminalSim'
import ApiTrackSelector from './ApiTrackSelector'
import TrackContent from './TrackContent'
import PhishingGame from './PhishingGame'
import HanziPractice from './HanziPractice'
import { useProgressStore } from '../../stores/useProgressStore'
import { tr } from '../../i18n'

// Los dos textos de un video, uno a la vez: el refuerzo escrito y lo que se dice
// en el audio (para quien no puede escuchar). Se cambia con las flechas.
function LessonText({ module, courseId }) {
  const texts = [
    module.content && { title: tr('Refuerzo de la clase', 'Class notes'), html: module.content },
    module.transcript && { title: tr('Texto del audio', 'Audio transcript'), html: module.transcript },
  ].filter(Boolean)
  const [i, setI] = useState(0)
  if (!texts.length) return null
  const arrow = (step, symbol, label) => texts.length > 1 && (
    <button type="button" onClick={() => setI((i + step + texts.length) % texts.length)} className={BUTTON} aria-label={label}>{symbol}</button>
  )
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center gap-2">
        {arrow(-1, '←', tr('Texto anterior', 'Previous text'))}
        <h2 className="flex-1 text-center text-sm font-bold text-text">
          {texts[i].title}{texts.length > 1 && <span className="ml-2 font-normal text-text-muted">{i + 1}/{texts.length}</span>}
        </h2>
        {arrow(1, '→', tr('Texto siguiente', 'Next text'))}
      </div>
      <TextLesson key={i} content={texts[i].html} courseId={courseId} moduleId={module.id} moduleTitle={module.title} />
    </div>
  )
}

// Vista de una clase (video o texto) estilo Platzi: el video grande a la
// izquierda con sus textos debajo, y al lado quiz, comentarios y recursos en pestañas. En móvil se apila. Se monta con key={módulo.id}.
const BUTTON = 'rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-text transition-colors hover:bg-surface-hover'

export default function LessonStage({ module, courseId, courseTitle, progressPct, prevModule, nextModule, onPrev, onNext, onOpenList, extra }) {
  const hasVideo = Boolean(module.videoId || module.videoSrc)
  const quizDone = useProgressStore((s) => s.isMissionDone(courseId, module.id, 'quiz'))

  const lesson = module.content && (
    <TextLesson content={module.content} courseId={courseId} moduleId={module.id} moduleTitle={module.title} />
  )

  const tabs = [
    module.quiz && {
      id: 'quiz',
      label: quizDone ? 'Quiz ✓' : 'Quiz',
      body: <ModuleQuiz courseId={courseId} module={module} />,
    },
    { id: 'comentarios', label: tr('Comentarios', 'Comments'), body: <CommentsPanel courseId={courseId} moduleId={module.id} /> },
    { id: 'recursos', label: tr('Recursos', 'Resources'), body: <ModuleResources module={module} className="min-h-[120px]" /> },
  ].filter(Boolean)
  const [tab, setTab] = useState(tabs[0].id)

  return (
    <div className="mx-auto grid w-full max-w-[1600px] gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)] lg:items-start">
      <section className="module-enter flex min-w-0 flex-col gap-3">
        {hasVideo ? (
          // El ancho se limita para que el video entero quepa en la pantalla.
          <div className="mx-auto w-full" style={{ maxWidth: 'max(32rem, calc((100dvh - 14rem) * 16 / 9))' }}>
            <div className="hidden md:block">
              <VideoPlayer src={module.videoSrc} videoId={module.videoId} className="w-full" />
            </div>
            <div className="md:hidden">
              <VerticalVideo module={module} />
            </div>
          </div>
        ) : lesson}

        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 basis-60">
            <h1 className="text-lg font-bold leading-snug text-text">{module.title}</h1>
            <p className="text-xs text-text-muted">{courseTitle} · {progressPct}%</p>
          </div>
          <button type="button" onClick={onOpenList} className={BUTTON}>📚 {tr('Ver clases', 'All lessons')}</button>
          {prevModule && (
            <button type="button" onClick={onPrev} className={BUTTON} title={prevModule.title} aria-label={tr('Clase anterior', 'Previous lesson')}>←</button>
          )}
          <button type="button" onClick={onNext} className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-background transition-opacity hover:opacity-90">
            {nextModule ? tr('Próxima clase →', 'Next lesson →') : tr('Volver al mapa', 'Back to map')}
          </button>
        </div>

        {hasVideo && <LessonText module={module} courseId={courseId} />}
        {extra}

        {/* Actividades que necesitan ancho: van debajo, no en el panel lateral. */}
        {module.terminalSim && <GitTerminalSim courseId={courseId} module={module} />}
        {module.trackSelector && <ApiTrackSelector courseId={courseId} module={module} />}
        {module.trackContent && <TrackContent courseId={courseId} module={module} />}
        {module.phishingGame && <PhishingGame courseId={courseId} module={module} />}
        {module.hanziPractice && <HanziPractice courseId={courseId} module={module} />}
      </section>

      <aside className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface/60 lg:sticky lg:top-3 lg:h-[calc(100dvh-5rem)]">
        <div role="tablist" className="flex shrink-0 gap-1 overflow-x-auto overflow-y-hidden border-b border-border p-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${
                tab === t.id ? 'bg-surface-hover text-text' : 'text-text-muted hover:text-text'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {/* Todas quedan montadas: cambiar de pestaña no borra un comentario a medias. */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 lg:pb-28">
          {tabs.map((t) => (
            <div key={t.id} role="tabpanel" hidden={tab !== t.id}>{t.body}</div>
          ))}
        </div>
      </aside>
    </div>
  )
}
