import { L } from './L'

// Estado real de cada pieza. Cámbialo aquí cuando algo se publique: lo leen la
// portada y la página del proyecto. kind: ok = disponible, dev = en desarrollo,
// plan = planeado.
export const roadmap = () => [
  {
    id: 'web', icon: '🌐', kind: 'ok',
    title: L('La academia en la web', 'The academy on the web', "L'académie sur le web"),
    text: L(
      'Cursos, mundos 3D, juegos, clases en vivo y tu mascota IA. Entras desde el navegador, en celular o computadora.',
      'Courses, 3D worlds, games, live classes and your AI pet. Open it in any browser, on phone or computer.',
      'Cours, mondes 3D, jeux, classes en direct et votre mascotte IA. Depuis le navigateur, sur mobile ou ordinateur.',
    ),
  },
  {
    id: 'desktop', icon: '💻', kind: 'dev',
    title: L('Software para Windows y Linux', 'Software for Windows and Linux', 'Logiciel pour Windows et Linux'),
    text: L(
      'La misma academia como programa instalable, con herramientas extra que no caben en la web.',
      'The same academy as an installable program, with extra tools that do not fit in the browser.',
      'La même académie en programme installable, avec des outils en plus.',
    ),
  },
  {
    id: 'android', icon: '📱', kind: 'dev',
    title: L('App para Android', 'Android app', 'Application Android'),
    text: L(
      'Tu cuenta y tu progreso en el teléfono, también como app instalada.',
      'Your account and progress on your phone, as an installed app too.',
      'Votre compte et votre progression sur le téléphone, en application installée.',
    ),
  },
  {
    id: 'creator', icon: '🎬', kind: 'dev',
    title: L('Creador de cursos con IA y editor de video', 'AI course creator and video editor', 'Créateur de cours IA et éditeur vidéo'),
    text: L(
      'Hash02: el tutor describe su curso y la IA arma lecciones, guion y video. Para que cualquiera pueda enseñar.',
      'Hash02: a tutor describes a course and AI builds lessons, script and video. So anyone can teach.',
      "Hash02 : un tuteur décrit son cours et l'IA crée leçons, script et vidéo. Pour que chacun puisse enseigner.",
    ),
  },
  {
    id: 'engine', icon: '🎮', kind: 'plan',
    title: L('Motor de videojuegos', 'Game engine', 'Moteur de jeux vidéo'),
    text: L(
      'Crear juegos educativos dentro de la propia plataforma y compartirlos con otros cursos.',
      'Build educational games inside the platform and share them across courses.',
      "Créer des jeux éducatifs dans la plateforme et les partager entre cours.",
    ),
  },
  {
    id: 'rust', icon: '🦀', kind: 'plan',
    title: L('Lenguaje de programación (Rust)', 'Programming language (Rust)', 'Langage de programmation (Rust)'),
    text: L(
      'Estamos explorando un lenguaje propio, pensado para enseñar a programar, que corra en la web y en el software.',
      'We are exploring a language of our own, made for teaching programming, running on web and desktop.',
      "Nous explorons un langage dédié à l'apprentissage de la programmation, sur le web et le logiciel.",
    ),
  },
]

export const statusLabel = (kind) =>
  ({
    ok: L('Disponible', 'Available', 'Disponible'),
    dev: L('En desarrollo', 'In development', 'En développement'),
    plan: L('Planeado', 'Planned', 'Prévu'),
  })[kind]
