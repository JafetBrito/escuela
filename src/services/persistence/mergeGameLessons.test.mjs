// node src/services/persistence/mergeGameLessons.test.mjs
import assert from 'node:assert/strict'
import { mergeGameLessons } from './mergeGameLessons.js'

const courses = { a: { modules: [{ id: 1 }, { id: 2 }, { id: 'x' }] } }
const before = { a: { selectedModuleId: 2, moduleProgress: [{ moduleId: 1, completed: true, notes: 'mías' }, { moduleId: 2, completed: false, notes: 'n' }] } }
const inbox = { a: ['1', '2', 'x', 'borrada'], sinCargar: ['5'] }

const first = mergeGameLessons(before, inbox, (id) => courses[id])
assert.deepEqual(first.progress.a.moduleProgress.map((p) => [p.moduleId, p.completed, p.notes]), [[1, true, 'mías'], [2, true, 'n'], ['x', true, '']])
assert.equal(first.progress.a.selectedModuleId, 2)
assert.deepEqual(first.keep, { a: ['2', 'x'], sinCargar: ['5'] })
assert.equal(before.a.moduleProgress[1].completed, false, 'no muta lo que recibe')

// ya guardadas: salen del buzón y no se toca nada
const second = mergeGameLessons(first.progress, first.keep, (id) => courses[id])
assert.deepEqual([second.changed, second.keep], [false, { sinCargar: ['5'] }])
console.log('mergeGameLessons: OK')
