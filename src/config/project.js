// Datos públicos del proyecto abierto. Un solo lugar para tocar al publicar.
export const PROJECT = {
  name: 'Oliver Academy',
  license: 'AGPL-3.0',
  siteUrl: 'https://jafetbrito.online',

  // Con false, los botones de GitHub salen como "se abre pronto".
  repoPublic: true,
  repoUrl: 'https://github.com/JafetBrito/escuela',

  // { label, url } cuando exista Open Collective / GitHub Sponsors / etc.
  funding: null,
}

export const repoLink = (path = '') => `${PROJECT.repoUrl}${path}`

const LINUX_DEB = `${PROJECT.repoUrl}/releases/latest/download/oliver-academy_amd64.deb`

export const LINUX_INSTALL = `wget -O oliver-academy_amd64.deb ${LINUX_DEB}
sudo apt update
sudo apt install ./oliver-academy_amd64.deb`

// Plataformas del software. `url: null` = todavía no hay instalador.
export const DOWNLOADS = [
  { id: 'windows', icon: '🪟', name: 'Windows', detail: '10 y 11', url: null },
  { id: 'linux', icon: '🐧', name: 'Linux', detail: 'Debian · Kali (.deb, x64)', url: LINUX_DEB },
  { id: 'android', icon: '🤖', name: 'Android', detail: 'APK', url: null },
]
