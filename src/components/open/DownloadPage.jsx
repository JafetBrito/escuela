import { Link } from 'react-router-dom'
import Button from '../shared/Button'
import PublicLayout from './PublicLayout'
import { PageHero, Section, SectionTitle, StatusChip, Card } from './ui'
import { L } from './L'
import LinuxInstall from './LinuxInstall'
import { DOWNLOADS } from '../../config/project'

const extras = () => [
  { icon: '🎬', title: L('Editor de video (Hash02)', 'Video editor (Hash02)', 'Éditeur vidéo (Hash02)'), text: L('Arma videos de tus cursos con voces, diapositivas y animaciones, o a partir de un guion de IA.', 'Build your course videos with voices, slides and animations, or from an AI script.', 'Créez les vidéos de vos cours avec voix, diapositives et animations, ou depuis un script IA.') },
  { icon: '🧠', title: L('Creador de cursos con IA', 'AI course creator', 'Créateur de cours IA'), text: L('Describe tu curso y obtén lecciones, preguntas y guion listos para revisar y publicar.', 'Describe your course and get lessons, questions and script ready to review and publish.', 'Décrivez votre cours et obtenez leçons, questions et script à relire et publier.') },
  { icon: '🔌', title: L('Pensado para poca conexión', 'Built for low connectivity', 'Pensé pour une faible connexion'), text: L('Contenido guardado en tu equipo para seguir aprendiendo sin internet.', 'Content stored on your device so you can keep learning offline.', 'Contenu sur votre appareil pour apprendre hors ligne.') },
  { icon: '🎮', title: L('Motor de juegos y programación', 'Game engine and programming', 'Moteur de jeux et programmation'), text: L('Más adelante: crear juegos educativos y programar con un lenguaje propio (explorando Rust).', 'Later on: build educational games and program with a language of our own (exploring Rust).', 'Plus tard : créer des jeux éducatifs et programmer avec un langage dédié (Rust à l’étude).')},
]

const pwa = () => [
  [L('💻 Computadora (Chrome, Edge, Brave)', '💻 Computer (Chrome, Edge, Brave)', '💻 Ordinateur (Chrome, Edge, Brave)'), L('Abre la academia y pulsa el icono de instalar que aparece en la barra de direcciones.', 'Open the academy and click the install icon in the address bar.', "Ouvrez l'académie et cliquez sur l'icône d'installation dans la barre d'adresse.")],
  [L('🤖 Android (Chrome)', '🤖 Android (Chrome)', '🤖 Android (Chrome)'), L('Menú ⋮ → «Instalar app» o «Añadir a la pantalla de inicio».', 'Menu ⋮ → “Install app” or “Add to Home screen”.', 'Menu ⋮ → « Installer l’application » ou « Ajouter à l’écran d’accueil ».')],
  [L('🍎 iPhone / iPad (Safari)', '🍎 iPhone / iPad (Safari)', '🍎 iPhone / iPad (Safari)'), L('Compartir → «Añadir a pantalla de inicio».', 'Share → “Add to Home Screen”.', 'Partager → « Sur l’écran d’accueil ».')],
]

export default function DownloadPage() {
  return (
    <PublicLayout>
      <PageHero
        eyebrow={L('Dos formas de entrar', 'Two ways in', "Deux façons d'entrer")}
        title={L('Web o software, tú eliges', 'Web or software, your choice', 'Web ou logiciel, à vous de choisir')}
        subtitle={L(
          'Ambas usan la misma cuenta y guardan el mismo progreso. Empieza en la web hoy y pásate al software cuando quieras.',
          'Both use the same account and keep the same progress. Start on the web today and move to the software whenever you like.',
          'Les deux utilisent le même compte et la même progression. Commencez sur le web, passez au logiciel quand vous voulez.',
        )}
      />

      <Section>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-4 rounded-3xl border border-primary/40 bg-gradient-to-br from-primary/10 via-surface to-surface p-8">
            <StatusChip kind="ok">{L('Disponible hoy', 'Available today', "Disponible aujourd'hui")}</StatusChip>
            <span className="text-5xl">🌐</span>
            <h2 className="text-2xl font-extrabold">{L('1 · Entrar por la web', '1 · Use the web', '1 · Entrer par le web')}</h2>
            <ul className="space-y-1.5 text-sm text-text-muted">
              <li>✔ {L('Sin instalar nada', 'Nothing to install', 'Rien à installer')}</li>
              <li>✔ {L('Celular, tablet y computadora', 'Phone, tablet and computer', 'Mobile, tablette et ordinateur')}</li>
              <li>✔ {L('Siempre la última versión', 'Always the latest version', 'Toujours la dernière version')}</li>
              <li>✔ {L('Solo necesitas registrarte', 'Just sign up', "Il suffit de s'inscrire")}</li>
            </ul>
            <Link to="/crear-cuenta" className="mt-auto"><Button className="w-full">{L('Registrarme y entrar', 'Sign up and enter', "S'inscrire et entrer")}</Button></Link>
          </div>
          <div className="flex flex-col gap-4 rounded-3xl border border-border bg-gradient-to-br from-[#34d399]/10 via-surface to-surface p-8">
            <StatusChip kind="dev">{L('En desarrollo', 'In development', 'En développement')}</StatusChip>
            <span className="text-5xl">💻</span>
            <h2 className="text-2xl font-extrabold">{L('2 · Descargar el software', '2 · Download the software', '2 · Télécharger le logiciel')}</h2>
            <ul className="space-y-1.5 text-sm text-text-muted">
              <li>✔ {L('Programa instalable para Windows, Linux y Android', 'Installable program for Windows, Linux and Android', 'Programme installable pour Windows, Linux et Android')}</li>
              <li>✔ {L('Tu misma cuenta y tu progreso', 'Your same account and progress', 'Même compte, même progression')}</li>
              <li>✔ {L('Herramientas para crear cursos y videos', 'Tools to create courses and videos', 'Outils pour créer cours et vidéos')}</li>
              <li>✔ {L('Código abierto: puedes compilarlo tú', 'Open source: you can build it yourself', 'Open source : compilez-le vous-même')}</li>
            </ul>
            <a href="#plataformas" className="mt-auto"><Button variant="secondary" className="w-full">{L('Ver plataformas', 'See platforms', 'Voir les plateformes')}</Button></a>
          </div>
        </div>
      </Section>

      <Section id="plataformas" className="!pt-0">
        <SectionTitle
          title={L('Plataformas del software', 'Software platforms', 'Plateformes du logiciel')}
          subtitle={L('Ya puedes probar la versión alpha en Linux. Windows y Android vienen después.', 'You can already try the Linux alpha. Windows and Android come next.', "La version alpha Linux est disponible. Windows et Android suivront.")}
        />
        <div className="grid gap-5 sm:grid-cols-3">
          {DOWNLOADS.map((d) => (
            <div key={d.id} className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface p-6 text-center">
              <span className="text-5xl">{d.icon}</span>
              <h3 className="text-xl font-bold">{d.name}</h3>
              <p className="text-xs text-text-muted">{d.detail}</p>
              {d.url ? (
                <a href={d.url} className="w-full"><Button className="w-full">{L('Descargar', 'Download', 'Télécharger')}</Button></a>
              ) : (
                <span className="w-full rounded-lg border border-dashed border-border px-4 py-3 text-sm font-semibold text-text-muted">
                  {L('Próximamente', 'Coming soon', 'Bientôt')}
                </span>
              )}
            </div>
          ))}
        </div>
        <LinuxInstall className="mt-8" />
      </Section>

      <Section className="!pt-0">
        <SectionTitle
          eyebrow={L('Lo que sumará el software', 'What the software will add', 'Ce que le logiciel apportera')}
          title={L('Más que la web', 'More than the web', 'Plus que le web')}
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {extras().map((x) => <Card key={x.title} icon={x.icon} title={x.title}>{x.text}</Card>)}
        </div>
        <p className="mt-4 text-center text-xs text-text-muted">
          {L('Funciones planeadas: pueden cambiar de orden o de forma antes de llegar.', 'Planned features: they may change order or shape before they land.', 'Fonctions prévues : elles peuvent évoluer avant leur sortie.')}
        </p>
      </Section>

      <Section className="!pt-0 !pb-24">
        <SectionTitle
          eyebrow={L('Mientras tanto', 'In the meantime', 'En attendant')}
          title={L('Instala la web como si fuera una app', 'Install the web as if it were an app', "Installez le web comme une application")}
          subtitle={L('Hoy ya puedes tener Oliver Academy en tu pantalla de inicio, con su icono, sin pasar por ninguna tienda.', 'Today you can already have Oliver Academy on your home screen with its own icon, no store needed.', "Dès aujourd'hui, Oliver Academy sur votre écran d'accueil, sans passer par un magasin.")}
        />
        <div className="grid gap-4 md:grid-cols-3">
          {pwa().map(([k, v]) => (
            <div key={k} className="rounded-2xl border border-border bg-surface p-5">
              <p className="font-bold">{k}</p>
              <p className="mt-1 text-sm text-text-muted">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link to="/colaborar" className="text-sm font-semibold text-primary hover:underline">
            {L('¿Quieres ayudar a construir los instaladores? →', 'Want to help build the installers? →', 'Envie d’aider à créer les installateurs ? →')}
          </Link>
        </div>
      </Section>
    </PublicLayout>
  )
}
