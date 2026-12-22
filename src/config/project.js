// Datos públicos del proyecto abierto. Un solo lugar para tocar al publicar.
export const PROJECT = {
  name: 'Oliver Academy',
  license: 'AGPL-3.0',
  siteUrl: 'https://jafetbrito.online',

  // ponytail: ponlo en true SOLO cuando el repositorio ya sea público (ver
  // docs/AUDITORIA-OPEN-SOURCE.md). Mientras sea false, los botones de GitHub
  // salen como "se abre pronto" en vez de llevar a una página 404.
  repoPublic: false,
  repoUrl: 'https://github.com/JafetBrito/escuela',

  // { label, url } cuando exista Open Collective / GitHub Sponsors / etc.
  funding: null,
}

export const repoLink = (path = '') => `${PROJECT.repoUrl}${path}`

// Plataformas del software. `url: null` = todavía no hay instalador.
export const DOWNLOADS = [
  { id: 'windows', icon: '🪟', name: 'Windows', detail: '10 y 11', url: null },
  { id: 'linux', icon: '🐧', name: 'Linux', detail: 'AppImage / .deb', url: null },
  { id: 'android', icon: '🤖', name: 'Android', detail: 'APK', url: null },
]
