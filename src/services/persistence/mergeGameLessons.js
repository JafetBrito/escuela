// El juego de escritorio deja en el buzón de la cuenta las clases completadas:
// { courseId: ['1', '2'] }. Aquí se suman al progreso. Solo marca la clase: ni
// XP ni monedas. `keep` es lo que sigue en el buzón: lo recién sumado (sale
// cuando ya se vea guardado) y lo de cursos que aún no cargan.
export function mergeGameLessons(progress, inbox, courseOf) {
  const merged = { ...progress }
  const keep = {}
  let changed = false
  for (const [courseId, ids] of Object.entries(inbox ?? {})) {
    if (!Array.isArray(ids)) continue
    const course = courseOf(courseId)
    if (!course) {
      keep[courseId] = ids
      continue
    }
    const state = merged[courseId] ?? { selectedModuleId: null, moduleProgress: [], moduleMissions: {} }
    let list = state.moduleProgress ?? []
    const added = []
    for (const id of ids) {
      const module = course.modules?.find((m) => String(m.id) === String(id))
      if (!module) continue
      const found = list.find((p) => p.moduleId === module.id)
      if (found?.completed) continue
      list = found
        ? list.map((p) => (p === found ? { ...p, completed: true } : p))
        : [...list, { moduleId: module.id, completed: true, exerciseAnswers: {}, notes: '' }]
      added.push(id)
    }
    if (added.length) {
      merged[courseId] = { ...state, moduleProgress: list }
      keep[courseId] = added
      changed = true
    }
  }
  return { progress: merged, keep, changed }
}
