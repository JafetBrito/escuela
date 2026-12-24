// Rutas del 3D de la web que, dentro de la app de escritorio, abren el juego.
// Las que no están aquí (salas en vivo, anfiteatro, editor…) siguen en la web.
const MAPS = {
  '/vr': 'campus', '/vr/plaza': 'campus', '/vr/campus': 'campus', '/vr/campus-clasico': 'campus',
  '/vr/hospital': 'hospital', '/vr/santuario': 'santuario', '/vr/oficinas': 'oficinas',
  '/vr/caverna': 'caverna', '/vr/cueva-platon': 'caverna', '/vr/salon': 'salon',
}

export function gameRoute(pathname) {
  const path = pathname.replace(/\/+$/, '')
  if (MAPS[path]) return { map: MAPS[path], zone: null }
  if (path.startsWith('/vr/salon/')) return { map: 'salon', zone: null }
  const academy = path.match(/^\/vr\/academia\/([^/]+)$/)
  // El código y no el nombre: la web traduce los textos según tu idioma.
  if (academy) return { map: 'campus', zone: academy[1] }
  return null
}
