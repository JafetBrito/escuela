// Recoge las clases que completaste en el juego de escritorio. El juego no toca
// tu progreso guardado (la web lo pisaría): las deja en user_metadata y la web
// las suma al entrar, al cargar los cursos y al volver a la ventana.
import { supabase } from '../supabase/client'
import { useAuthStore } from '../../stores/useAuthStore'
import { useProgressStore } from '../../stores/useProgressStore'
import { useCourseContentStore } from '../../stores/useCourseContentStore'
import { getCourseData } from '../../data/courseRegistry'
import { mergeGameLessons } from './mergeGameLessons'

let busy = false

async function pull() {
  const { user, restoringSnapshot } = useAuthStore.getState()
  if (busy || !supabase || !user || restoringSnapshot || !useCourseContentStore.getState().loaded) return
  busy = true
  try {
    const { data } = await supabase.auth.getUser()
    const inbox = data?.user?.user_metadata?.game_lessons
    if (!inbox || !Object.keys(inbox).length) return
    const { progress, keep, changed } = mergeGameLessons(useProgressStore.getState().progress, inbox, getCourseData)
    if (changed) useProgressStore.setState({ progress }) // el autoguardado lo sube
    if (JSON.stringify(keep) !== JSON.stringify(inbox)) await supabase.auth.updateUser({ data: { game_lessons: keep } })
  } finally {
    busy = false
  }
}

export function startGameLessons() {
  const soon = () => setTimeout(pull, 0) // fuera del aviso de sesión de supabase
  window.addEventListener('focus', soon)
  useAuthStore.subscribe((s, prev) => { if (prev.restoringSnapshot && !s.restoringSnapshot) soon() })
  useCourseContentStore.subscribe((s, prev) => { if (s.loaded && !prev.loaded) soon() })
}
