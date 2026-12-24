// node src/components/appShell/gameRoute.test.mjs
import assert from 'node:assert/strict'
import { gameRoute } from './gameRoute.js'

assert.equal(gameRoute('/vr').map, 'campus')
assert.equal(gameRoute('/vr/plaza/').map, 'campus')
assert.equal(gameRoute('/vr/salon/intro-filosofia').map, 'salon')
assert.deepEqual(gameRoute('/vr/academia/ia'), { map: 'campus', zone: 'ia' })
for (const web of ['/dashboard', '/vr-templo', '/vr/sala/abc', '/vr/editor', '/vrx']) assert.equal(gameRoute(web), null, web)
console.log('gameRoute: OK')
