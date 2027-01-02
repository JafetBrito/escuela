import { useMemo, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import Button from '../shared/Button'
import MascotMesh from '../mascot/MascotMesh'
import PublicLayout from '../open/PublicLayout'
import { Section, SectionTitle, StatusChip, RepoButton, Card } from '../open/ui'
import { roadmap, statusLabel } from '../open/roadmap'
import { L } from '../open/L'
import LinuxInstall from '../open/LinuxInstall'
import courses from '../../data/courses.json'
import { useAuthStore } from '../../stores/useAuthStore'
import { getMascotById } from '../../data/mascotRegistry'
import { getCategoryMeta } from '../../data/categoryMeta'
import { isSupabaseConfigured } from '../../services/supabase/client'
import { useI18n } from '../../i18n'
import { PROJECT } from '../../config/project'

const ORANGE_CAT = getMascotById(8)

function AnnouncementBar() {
  return (
    <Link
      to="/proyecto"
      className="block bg-gradient-to-r from-primary via-[#fb923c] to-[#34d399] px-4 py-2 text-center text-sm font-bold text-background hover:brightness-110"
    >
      🎉 {L('¡Oliver Academy ahora es Open Source!', 'Oliver Academy is now Open Source!', 'Oliver Academy est désormais Open Source !')}{' '}
      <span className="underline underline-offset-2">{L('Conoce el proyecto →', 'Learn about the project →', 'Découvrir le projet →')}</span>
    </Link>
  )
}

export default function LandingPage() {
  const { t } = useI18n()
  const session = useAuthStore((s) => s.session)
  const isUnlocked = useAuthStore((s) => s.isUnlocked)
  const loggedIn = isSupabaseConfigured() ? Boolean(session) : isUnlocked

  const categories = useMemo(() => {
    const groups = new Map()
    for (const course of courses) {
      const key = course.category ?? 'Otros'
      if (!groups.has(key)) groups.set(key, { total: 0, available: 0 })
      const entry = groups.get(key)
      entry.total += 1
      if (!course.locked) entry.available += 1
    }
    return Array.from(groups.entries())
      .map(([category, stats]) => ({ category, ...stats, ...getCategoryMeta(category) }))
      .sort((a, b) => b.available - a.available)
  }, [])

  const availableCourses = courses.filter((c) => !c.locked).length
  const start = loggedIn ? '/dashboard' : '/crear-cuenta'

  const stats = [
    { value: `${availableCourses}+`, label: L('Cursos disponibles', 'Courses available', 'Cours disponibles') },
    { value: categories.length, label: L('Áreas del saber', 'Fields of knowledge', 'Domaines') },
    { value: '100%', label: L('Gratis para aprender', 'Free to learn', 'Gratuit pour apprendre') },
    { value: PROJECT.license, label: L('Código abierto', 'Open source', 'Open source') },
  ]

  const demos = [
    {
      icon: '🏎️', to: '/carrera',
      title: L('Oliver Racing', 'Oliver Racing', 'Oliver Racing'),
      text: L('Carreras 3D donde cada bifurcación es una pregunta. Hasta 1000 km/h.', '3D racing where every fork is a question. Up to 1000 km/h.', 'Courses 3D où chaque bifurcation est une question.'),
    },
    {
      icon: '⌨️', to: '/demo#terminal',
      title: L('Terminal interactiva', 'Interactive terminal', 'Terminal interactif'),
      text: L('Practica Git escribiendo comandos de verdad, con pistas.', 'Practice Git by typing real commands, with hints.', 'Pratiquez Git avec de vraies commandes.'),
    },
    {
      icon: '🐱', to: '/demo#mascotas',
      title: L('Conoce a tu mascota', 'Meet your pet', 'Rencontrez votre mascotte'),
      text: L('Mascotas 3D que te acompañan clase por clase.', '3D pets that go with you lesson by lesson.', 'Des mascottes 3D vous accompagnent.'),
    },
    {
      icon: '📚', to: '/demo#cursos',
      title: L('Explora los cursos', 'Browse the courses', 'Parcourez les cours'),
      text: L('Mira todo el catálogo sin crear cuenta.', 'See the whole catalog without an account.', 'Tout le catalogue sans compte.'),
    },
  ]

  return (
    <PublicLayout banner={<AnnouncementBar />}>
      {/* ───────── Hero ───────── */}
      <section className="relative isolate overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="aurora absolute -top-32 left-1/4 h-[34rem] w-[34rem] rounded-full bg-primary/25 blur-3xl" />
          <div className="aurora absolute bottom-0 right-0 h-80 w-80 rounded-full bg-[#34d399]/20 blur-3xl [animation-delay:-5s]" />
          <div className="aurora absolute -left-24 top-1/2 h-72 w-72 rounded-full bg-[#38bdf8]/15 blur-3xl [animation-delay:-9s]" />
        </div>

        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 md:grid-cols-[1.15fr_0.85fr] md:px-12 md:py-24">
          <div className="flex flex-col items-start gap-6 text-left">
            <span className="rounded-full border border-primary/30 bg-primary/10 px-4 py-1 text-sm font-semibold text-primary">
              {L('✨ Código abierto · Gratis · Para todos', '✨ Open source · Free · For everyone', '✨ Open source · Gratuit · Pour tous')}
            </span>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
              {L('Aprender debe ser', 'Learning should be', 'Apprendre doit être')}{' '}
              <span className="text-shine bg-gradient-to-r from-primary via-[#fde047] to-[#34d399] bg-clip-text text-transparent">
                {L('libre.', 'free.', 'libre.')}
              </span>
            </h1>
            <p className="max-w-xl text-lg text-text-muted">
              {L(
                'Oliver Academy es una escuela abierta: cursos, mundos 3D, juegos y una mascota IA que te acompaña. Sin muros de pago, con el código a la vista, hecha para quien quiere aprender.',
                'Oliver Academy is an open school: courses, 3D worlds, games and an AI pet by your side. No paywalls, code in plain sight, built for anyone who wants to learn.',
                "Oliver Academy est une école ouverte : cours, mondes 3D, jeux et une mascotte IA à vos côtés. Sans paywall, code visible, pour tous ceux qui veulent apprendre.",
              )}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link to={start}>
                <Button className="w-full px-8 py-4 text-lg shadow-lg shadow-primary/25 sm:w-auto">
                  {loggedIn ? t('landing.hero.ctaLoggedIn') : L('Crear cuenta gratis', 'Create a free account', 'Créer un compte gratuit')}
                </Button>
              </Link>
              <Link to="/demo">
                <Button variant="secondary" className="w-full px-8 py-4 text-lg sm:w-auto">
                  {L('Probar sin cuenta', 'Try it without an account', 'Essayer sans compte')}
                </Button>
              </Link>
            </div>
            <p className="text-sm text-text-muted">
              {L('Solo necesitas registrarte: sin tarjeta, sin llaves, sin costo.', 'You only need to sign up: no card, no keys, no cost.', "Il suffit de s'inscrire : sans carte, sans clé, sans frais.")}{' '}
              <Link to="/descargar" className="font-semibold text-primary hover:underline">
                {L('¿Prefieres descargarlo?', 'Prefer to download it?', 'Vous préférez le télécharger ?')}
              </Link>
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-primary/40 via-transparent to-[#34d399]/40 blur-xl" />
            <div className="relative aspect-square overflow-hidden rounded-[2rem] border border-border bg-surface/80 shadow-2xl backdrop-blur">
              <Canvas camera={{ position: [0, 0, 3.5], fov: 45 }}>
                <ambientLight intensity={0.7} />
                <directionalLight position={[3, 4, 3]} intensity={1.3} />
                <Suspense fallback={null}>
                  <MascotMesh mascot={ORANGE_CAT} />
                </Suspense>
              </Canvas>
            </div>
            <span className="absolute -left-3 top-8 animate-[float_6s_ease-in-out_infinite] rounded-full border border-emerald-400/40 bg-background/90 px-3 py-1 text-xs font-bold text-emerald-300 shadow-lg">
              ⭐ Open Source
            </span>
            <span className="absolute -right-3 top-1/2 animate-[float_6s_ease-in-out_infinite] rounded-full border border-primary/40 bg-background/90 px-3 py-1 text-xs font-bold text-primary shadow-lg [animation-delay:-2s]">
              {PROJECT.license}
            </span>
            <span className="absolute -bottom-3 left-10 animate-[float_6s_ease-in-out_infinite] rounded-full border border-sky-400/40 bg-background/90 px-3 py-1 text-xs font-bold text-sky-300 shadow-lg [animation-delay:-4s]">
              🆓 {L('Gratis', 'Free', 'Gratuit')}
            </span>
          </div>
        </div>

        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-3 px-6 pb-14 sm:grid-cols-4 md:px-12">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-border bg-surface/60 p-4 text-center backdrop-blur-sm">
              <p className="text-2xl font-extrabold text-primary">{s.value}</p>
              <p className="text-xs text-text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <Section className="!pt-0">
        <LinuxInstall className="mx-auto max-w-4xl" />
      </Section>

      {/* ───────── Dos formas de entrar ───────── */}
      <Section id="entrar">
        <SectionTitle
          eyebrow={L('Dos formas de entrar', 'Two ways in', 'Deux façons d\u2019entrer')}
          title={L('Elige cómo quieres aprender', 'Choose how you want to learn', 'Choisissez comment apprendre')}
          subtitle={L('La misma cuenta, el mismo progreso. Tú decides dónde.', 'Same account, same progress. You choose where.', 'Même compte, même progression. Vous choisissez où.')}
        />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="relative flex flex-col gap-4 overflow-hidden rounded-3xl border border-primary/40 bg-gradient-to-br from-primary/10 via-surface to-surface p-8">
            <StatusChip kind="ok">{statusLabel('ok')}</StatusChip>
            <span className="text-5xl">🌐</span>
            <h3 className="text-2xl font-extrabold">{L('En la web', 'On the web', 'Sur le web')}</h3>
            <p className="text-text-muted">
              {L(
                'Abre el navegador, crea tu cuenta y entra. No instalas nada. Funciona en celular, tablet y computadora.',
                'Open your browser, create your account and go in. Nothing to install. Works on phone, tablet and computer.',
                'Ouvrez le navigateur, créez votre compte et entrez. Rien à installer. Mobile, tablette, ordinateur.',
              )}
            </p>
            <Link to={start} className="mt-auto">
              <Button className="w-full">{loggedIn ? t('landing.hero.ctaLoggedIn') : L('Registrarme y entrar', 'Sign up and enter', "S'inscrire et entrer")}</Button>
            </Link>
          </div>
          <div className="relative flex flex-col gap-4 overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-[#34d399]/10 via-surface to-surface p-8">
            <StatusChip kind="dev">{statusLabel('dev')}</StatusChip>
            <span className="text-5xl">💻</span>
            <h3 className="text-2xl font-extrabold">{L('Con el software', 'With the software', 'Avec le logiciel')}</h3>
            <p className="text-text-muted">
              {L(
                'Descarga Oliver Academy para Windows, Linux o Android y entra con tu misma cuenta. Además trae herramientas para crear tus propios cursos y videos.',
                'Download Oliver Academy for Windows, Linux or Android and sign in with the same account. It also brings tools to create your own courses and videos.',
                'Téléchargez Oliver Academy pour Windows, Linux ou Android et connectez-vous avec le même compte. Avec des outils pour créer vos cours et vidéos.',
              )}
            </p>
            <Link to="/descargar" className="mt-auto">
              <Button variant="secondary" className="w-full">{L('Ver plataformas', 'See platforms', 'Voir les plateformes')}</Button>
            </Link>
          </div>
        </div>
      </Section>

      {/* ───────── Demo sin cuenta ───────── */}
      <Section id="demo" className="!pt-4">
        <SectionTitle
          eyebrow={L('Sin registrarte', 'No sign-up needed', 'Sans inscription')}
          title={L('Pruébalo ahora mismo', 'Try it right now', 'Essayez maintenant')}
          subtitle={L('No te pedimos nada para que veas de qué trata. Entra, juega y decide después.', 'We ask for nothing so you can see what it is about. Jump in, play, decide later.', 'Rien à fournir pour voir de quoi il s\u2019agit. Essayez, puis décidez.')}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {demos.map((d) => (
            <Link key={d.title} to={d.to} className="group flex flex-col gap-2 rounded-2xl border border-border bg-surface p-5 transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10">
              <span className="text-4xl transition-transform group-hover:scale-110">{d.icon}</span>
              <h3 className="text-lg font-bold">{d.title}</h3>
              <p className="text-sm text-text-muted">{d.text}</p>
              <span className="mt-auto pt-2 text-sm font-semibold text-primary">{L('Probar →', 'Try →', 'Essayer →')}</span>
            </Link>
          ))}
        </div>
      </Section>

      {/* ───────── Cómo funciona ───────── */}
      <Section className="!pt-4">
        <SectionTitle
          title={L('Empezar toma un minuto', 'Getting started takes a minute', 'Démarrer prend une minute')}
          subtitle={L('Sin llaves, sin pagos, sin letra pequeña.', 'No keys, no payments, no fine print.', 'Sans clé, sans paiement, sans petites lignes.')}
        />
        <div className="grid gap-6 md:grid-cols-3">
          <Card icon="📝" title={L('1. Regístrate', '1. Sign up', '1. Inscrivez-vous')}>
            {L('Con tu correo o con Google. Es gratis y con eso entras a todos los cursos.', 'With your email or Google. It is free and gets you into every course.', 'Avec votre e-mail ou Google. Gratuit, et tous les cours sont accessibles.')}
          </Card>
          <Card icon="🤖" title={L('2. Conoce a tu mascota', '2. Meet your pet', '2. Rencontrez votre mascotte')}>
            {L('Una mascota IA en 3D te acompaña en cada clase, responde dudas y celebra tu progreso.', 'A 3D AI pet goes with you in every class, answers questions and celebrates your progress.', 'Une mascotte IA 3D vous accompagne, répond à vos questions et fête vos progrès.')}
          </Card>
          <Card icon="🚀" title={L('3. Aprende y juega', '3. Learn and play', '3. Apprenez et jouez')}>
            {L('Avanza por misiones, gana monedas y experiencia, explora mundos 3D y compite en juegos que enseñan.', 'Progress through quests, earn coins and XP, explore 3D worlds and compete in games that teach.', 'Progressez par missions, gagnez pièces et XP, explorez des mondes 3D.')}
          </Card>
        </div>
      </Section>

      {/* ───────── Categorías ───────── */}
      <Section className="!pt-4">
        <SectionTitle
          title={L('Un catálogo que no deja de crecer', 'A catalog that keeps growing', 'Un catalogue qui grandit')}
          subtitle={L('Del código a la medicina, del chino a la ciberseguridad.', 'From code to medicine, from Chinese to cybersecurity.', 'Du code à la médecine, du chinois à la cybersécurité.')}
        />
        <div className="flex flex-wrap justify-center gap-2.5">
          {categories.slice(0, 18).map((cat) => (
            <span key={cat.category} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm">
              <span>{cat.icon}</span>
              <span className="font-semibold">{cat.category}</span>
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-bold text-primary">{cat.available || cat.total}</span>
            </span>
          ))}
          <Link to="/demo#cursos" className="inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-bold text-primary hover:bg-primary/20">
            {L(`Ver los ${availableCourses} cursos →`, `See all ${availableCourses} courses →`, `Voir les ${availableCourses} cours →`)}
          </Link>
        </div>
      </Section>

      {/* ───────── Open source + hoja de ruta ───────── */}
      <Section id="open-source" className="!pt-4">
        <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/10 via-surface to-[#34d399]/10 p-8 md:p-12">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="flex flex-col gap-4">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Open Source</p>
              <h2 className="text-3xl font-extrabold leading-tight md:text-4xl">
                {L('Una escuela que le pertenece a todos', 'A school that belongs to everyone', 'Une école qui appartient à tous')}
              </h2>
              <p className="text-text-muted">
                {L(
                  'Decidimos abrir el código de Oliver Academy bajo la licencia AGPL-3.0. No buscamos hacernos ricos vendiendo acceso: buscamos que más personas aprendan, enseñen y mejoren la plataforma. Nos sostendremos con donaciones y financiación de quienes comparten esta filosofía.',
                  'We decided to open the Oliver Academy code under the AGPL-3.0 license. We are not trying to get rich selling access: we want more people to learn, teach and improve the platform. We will be sustained by donations and funding from people who share this philosophy.',
                  "Nous ouvrons le code d'Oliver Academy sous licence AGPL-3.0. Nous ne cherchons pas à nous enrichir en vendant l'accès : nous voulons que plus de gens apprennent, enseignent et améliorent la plateforme, grâce aux dons et au financement de ceux qui partagent cette philosophie.",
                )}
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/proyecto"><Button className="w-full sm:w-auto">{L('Leer sobre el proyecto', 'Read about the project', 'Lire sur le projet')}</Button></Link>
                <RepoButton>⭐ {L('Código en GitHub', 'Code on GitHub', 'Code sur GitHub')}</RepoButton>
              </div>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {roadmap().map((r) => (
                <li key={r.id} className="flex flex-col gap-2 rounded-2xl border border-border bg-background/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xl">{r.icon}</span>
                    <StatusChip kind={r.kind}>{statusLabel(r.kind)}</StatusChip>
                  </div>
                  <p className="text-sm font-bold leading-snug">{r.title}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* ───────── Colaboradores ───────── */}
      <Section className="!pt-4">
        <div className="grid items-center gap-8 rounded-3xl border border-border bg-surface p-8 md:grid-cols-[1.2fr_0.8fr] md:p-12">
          <div className="flex flex-col gap-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{L('Buscamos colaboradores', 'We need contributors', 'Nous cherchons des contributeurs')}</p>
            <h2 className="text-3xl font-extrabold leading-tight">
              {L('¿Programas, enseñas, traduces o dibujas? Te necesitamos.', 'Do you code, teach, translate or draw? We need you.', 'Vous codez, enseignez, traduisez ou dessinez ? On a besoin de vous.')}
            </h2>
            <p className="text-text-muted">
              {L(
                'Tutores que creen cursos, desarrolladores, traductores, artistas 2D y 3D, diseñadores y gente que pruebe y reporte errores. Cada aporte llega a estudiantes reales.',
                'Tutors who create courses, developers, translators, 2D and 3D artists, designers and people who test and report bugs. Every contribution reaches real students.',
                'Tuteurs créateurs de cours, développeurs, traducteurs, artistes 2D/3D, designers et testeurs. Chaque contribution touche de vrais élèves.',
              )}
            </p>
            <Link to="/colaborar" className="w-fit"><Button>{L('Quiero colaborar', 'I want to contribute', 'Je veux contribuer')}</Button></Link>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center text-3xl">
            {['👩‍💻', '🧑‍🏫', '🌍', '🎨', '🧪', '🛡️'].map((e) => (
              <div key={e} className="rounded-2xl border border-border bg-background/60 py-5">{e}</div>
            ))}
          </div>
        </div>
      </Section>

      {/* ───────── CTA final ───────── */}
      <Section className="!pt-4 !pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/15 via-surface to-[#34d399]/10 p-10 text-center">
          <div className="pointer-events-none absolute -left-16 -bottom-16 h-52 w-52 rounded-full bg-[#34d399]/20 blur-3xl" />
          <h2 className="text-3xl font-extrabold md:text-4xl">{L('Tu mascota ya te está esperando 🐾', 'Your pet is already waiting for you 🐾', 'Votre mascotte vous attend déjà 🐾')}</h2>
          <p className="mx-auto mt-3 max-w-xl text-text-muted">
            {L('Crea tu cuenta gratis y entra a todos los cursos. Sin tarjeta, sin llaves.', 'Create your free account and get into every course. No card, no keys.', 'Créez votre compte gratuit et accédez à tous les cours. Sans carte, sans clé.')}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to={start}><Button className="px-8 py-4 text-lg shadow-lg shadow-primary/25">{loggedIn ? t('landing.finalCta.ctaLoggedIn') : L('Crear mi cuenta', 'Create my account', 'Créer mon compte')}</Button></Link>
            <Link to="/descargar"><Button variant="secondary" className="px-8 py-4 text-lg">{L('Descargar el software', 'Download the software', 'Télécharger le logiciel')}</Button></Link>
          </div>
        </div>
      </Section>
    </PublicLayout>
  )
}
