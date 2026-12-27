import { useState, useMemo, useEffect, useRef } from 'react'
import TypedText from './TypedText'
import { useChatStore } from '../../stores/useChatStore'
import { useMascotStore } from '../../stores/useMascotStore'
import { useInventoryStore } from '../../stores/useInventoryStore'
import { useItemEffectsStore } from '../../stores/useItemEffectsStore'
import { useProgressStore } from '../../stores/useProgressStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useMascotMemoryStore } from '../../stores/useMascotMemoryStore'
import { getMascotById } from '../../data/mascotRegistry'
import { getCourseData } from '../../data/courseRegistry'

export default function ChatPanel({ className = '', module, courseId, prefill = '', autoSend = false }) {
  // Si autoSend, el mensaje se manda solo al montar (ver efecto más abajo)
  // — el input arranca vacío en vez de con el prefill, así no queda un
  // texto "fantasma" en la caja justo después de haberse enviado ya.
  const [input, setInput] = useState(autoSend ? '' : prefill)
  // Guarda contra el doble-invoke de efectos de StrictMode en desarrollo
  // (monta→desmonta→monta) — sin esto, autoSend mandaba el mensaje 2 veces.
  const autoSentRef = useRef(false)
  const messages = useChatStore((s) => s.messages)
  const isSending = useChatStore((s) => s.isSending)
  const send = useChatStore((s) => s.send)
  const selectedMascotId = useMascotStore((s) => s.selectedMascotId)
  const inventory = useInventoryStore((s) => s.items)
  const summaryLensActive = useItemEffectsStore((s) => !!s.activeItems['lente-resumen'])
  const completeMission = useProgressStore((s) => s.completeMission)
  const settingsMascotName = useSettingsStore((s) => s.mascotName)
  const activeCredentialId = useSettingsStore((s) => s.activeCredentialId)
  const identity = useSettingsStore((s) => s.identity)
  const soulRules = useSettingsStore((s) => s.soulRules)
  const userProfile = useSettingsStore((s) => s.userProfile)
  const aiTone = useSettingsStore((s) => s.aiTone)
  const aiVerbosity = useSettingsStore((s) => s.aiVerbosity)
  const agentMode = useSettingsStore((s) => s.agentMode)
  const toolsEnabled = useSettingsStore((s) => s.toolsEnabled)
  const temperature = useSettingsStore((s) => s.temperature)
  const maxTokens = useSettingsStore((s) => s.maxTokens)
  const customInstructions = useSettingsStore((s) => s.customInstructions)
  // Selecciona el array crudo (referencia estable) y deriva con useMemo. Antes
  // el selector hacía `.map(...)` devolviendo un array NUEVO en cada render, lo
  // que con zustand/useSyncExternalStore puede reventar el render en bucle
  // ("getSnapshot should be cached") — el crash al abrir el chat de la mascota.
  const memories = useMascotMemoryStore((s) => s.memories)
  const longTermMemories = useMemo(() => (memories ?? []).map((m) => m.content), [memories])
  const mascotName = settingsMascotName || getMascotById(selectedMascotId).name
  const courseData = courseId ? getCourseData(courseId) : null

  const sendMessage = (content) => {
    if (!content.trim()) return
    send(content.trim(), {
      connectionId: activeCredentialId,
      mascotName,
      identity,
      soulRules,
      userProfile,
      aiTone,
      aiVerbosity,
      agentMode,
      toolsEnabled,
      temperature,
      maxTokens,
      customInstructions,
      longTermMemories,
      course: courseData
        ? { title: courseData.title, instructions: courseData.aiInstructions ?? courseData.ai_instructions }
        : undefined,
      module: module
        ? { title: module.title, description: module.description }
        : undefined,
      inventory,
    })
    if (module && courseId) completeMission(courseId, module.id, 'chat')
  }

  // Manda el prefill solo al montar (ej. desde "preguntarle a tu mascota" en
  // /buscar) — no depende de `sendMessage`/`prefill` en el array de
  // dependencias a propósito, para que corra una sola vez por montaje y no
  // se repita si algo más re-renderiza este panel.
  useEffect(() => {
    if (autoSend && prefill.trim() && !autoSentRef.current) {
      autoSentRef.current = true
      sendMessage(prefill)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    sendMessage(input)
    setInput('')
  }

  const handleSummary = () => {
    if (module) {
      sendMessage(`Hazme un resumen breve y claro de la clase "${module.title}": ${module.description}`)
    } else {
      sendMessage('Hazme un resumen breve de lo que hemos hablado hasta ahora y de mi progreso.')
    }
  }

  return (
    <div className={`flex flex-col rounded-xl border border-border bg-surface ${className}`}>
      <div className="border-b border-border px-4 py-3 text-sm font-semibold">
        Chat con tu mascota
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <p className="text-sm text-text-muted">
            Pregúntale algo a tu compañero sobre esta clase.
          </p>
        )}
        {messages.map((msg, i) => {
          const isLast = i === messages.length - 1
          return (
            <div
              key={i}
              className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                msg.role === 'user'
                  ? 'ml-auto bg-primary text-background'
                  : 'bg-surface-hover text-text'
              }`}
            >
              {msg.role === 'assistant' && isLast ? (
                <TypedText text={msg.content} />
              ) : (
                msg.content
              )}
            </div>
          )
        })}
        {isSending && (
          <div className="max-w-[85%] rounded-lg bg-surface-hover px-3 py-2 text-sm text-text-muted">
            Escribiendo…
          </div>
        )}
      </div>

      {summaryLensActive && (
        <div className="border-t border-border px-3 pt-2">
          <button
            onClick={handleSummary}
            disabled={isSending}
            className="w-full rounded-lg border border-primary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 disabled:opacity-50"
          >
            🔍 Generar resumen {module ? 'de esta clase' : 'de mi progreso'}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-border p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escribe tu mensaje…"
          // text-base (16px), no text-sm: por debajo de 16px, Chrome/Safari en
          // móvil hacen zoom-in automático al enfocar el input — y como esto
          // vive en un widget flotante presente en TODAS las páginas de curso,
          // ese zoom se queda "pegado" al navegar entre clases (SPA, sin
          // recarga completa) hasta que el usuario lo corrige a mano con pellizco.
          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-base outline-none focus:border-primary"
        />
        <button
          type="submit"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-background hover:bg-primary-hover"
        >
          Enviar
        </button>
      </form>
    </div>
  )
}
