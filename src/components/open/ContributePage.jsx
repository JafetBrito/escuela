import { Link } from 'react-router-dom'
import Button from '../shared/Button'
import PublicLayout from './PublicLayout'
import { PageHero, Section, SectionTitle, RepoButton, Card } from './ui'
import { L } from './L'

const roles = () => [
  { icon: '👩‍💻', title: L('Desarrolladores/as', 'Developers', 'Développeurs'), text: L('React, three.js, Supabase… y más adelante Rust para el software y el lenguaje. Hay mucho por pulir y por construir.', 'React, three.js, Supabase… and later Rust for the software and the language. Plenty to polish and to build.', 'React, three.js, Supabase… puis Rust pour le logiciel et le langage.') },
  { icon: '🧑‍🏫', title: L('Tutores y creadores de cursos', 'Tutors and course creators', 'Tuteurs et créateurs de cours'), text: L('Si sabes algo y quieres enseñarlo, tu curso puede llegar a miles. Te daremos herramientas de video e IA.', 'If you know something and want to teach it, your course can reach thousands. We will give you video and AI tools.', 'Si vous savez quelque chose et voulez l’enseigner, votre cours peut toucher des milliers de personnes.') },
  { icon: '🌍', title: L('Traductores', 'Translators', 'Traducteurs'), text: L('Hoy hablamos español, inglés y francés. Cada idioma nuevo abre la escuela a más gente.', 'Today we speak Spanish, English and French. Every new language opens the school to more people.', 'Aujourd’hui : espagnol, anglais, français. Chaque langue ouvre l’école à plus de monde.') },
  { icon: '🎨', title: L('Artistas 2D y 3D', '2D and 3D artists', 'Artistes 2D et 3D'), text: L('Modelos low-poly, animaciones, ilustraciones y música con licencia clara. Los mundos necesitan tu mano.', 'Low-poly models, animations, illustrations and music with a clear license. The worlds need your hand.', 'Modèles low-poly, animations, illustrations et musique sous licence claire.') },
  { icon: '🧪', title: L('Pruebas y seguridad', 'Testing and security', 'Tests et sécurité'), text: L('Prueba, rompe y reporta. Revisar políticas de base de datos y privacidad de menores es de lo más valioso.', 'Test, break and report. Reviewing database policies and minors’ privacy is among the most valuable work.', 'Testez, cassez, signalez. Auditer la base de données et la vie privée des mineurs est précieux.') },
  { icon: '📣', title: L('Comunidad y difusión', 'Community and outreach', 'Communauté et diffusion'), text: L('Cuenta el proyecto en tu escuela, tu barrio o tus redes. Una escuela libre crece de boca en boca.', 'Tell your school, your neighbourhood or your network. A free school grows by word of mouth.', 'Parlez du projet autour de vous. Une école libre grandit par le bouche-à-oreille.') },
]

const steps = () => [
  [L('Mira cómo funciona', 'See how it works', 'Voyez comment ça marche'), L('Lee el README y la guía CONTRIBUTING del repositorio.', 'Read the repository README and the CONTRIBUTING guide.', 'Lisez le README et le guide CONTRIBUTING du dépôt.')],
  [L('Elige algo pequeño', 'Pick something small', 'Choisissez petit'), L('Una traducción, una errata, un bug o una lección. Empezar chico está bien.', 'A translation, a typo, a bug or a lesson. Starting small is fine.', 'Une traduction, une coquille, un bug ou une leçon. Commencer petit, c’est bien.')],
  [L('Cuéntanos', 'Tell us', 'Dites-le nous'), L('Abre un issue o escribe en las discusiones para no duplicar trabajo.', 'Open an issue or post in the discussions so we do not duplicate work.', 'Ouvrez une issue ou écrivez dans les discussions.')],
  [L('Envía tu aporte', 'Send your contribution', 'Envoyez votre contribution'), L('Haz un fork, tu cambio y un pull request. Lo revisamos con cariño.', 'Fork, make your change and open a pull request. We review it with care.', 'Fork, modification et pull request. Nous la relisons avec soin.')],
]

const firsts = () => [
  L('Traducir lecciones al inglés o al francés', 'Translate lessons into English or French', 'Traduire des leçons en anglais ou en français'),
  L('Corregir erratas y datos de los cursos', 'Fix typos and facts in the courses', 'Corriger coquilles et erreurs dans les cours'),
  L('Probar la app en tu celular y reportar fallos', 'Test the app on your phone and report issues', 'Tester l’app sur mobile et signaler les problèmes'),
  L('Mejorar accesibilidad: contraste, teclado, lectores de pantalla', 'Improve accessibility: contrast, keyboard, screen readers', 'Améliorer l’accessibilité : contraste, clavier, lecteurs d’écran'),
  L('Documentar cómo montar tu propia copia', 'Document how to host your own copy', 'Documenter l’installation de votre propre copie'),
  L('Crear un curso corto sobre algo que dominas', 'Create a short course on something you master', 'Créer un court cours sur ce que vous maîtrisez'),
]

export default function ContributePage() {
  return (
    <PublicLayout>
      <PageHero
        eyebrow={L('🤝 Buscamos colaboradores', '🤝 We need contributors', '🤝 Nous cherchons des contributeurs')}
        title={L('Construyamos la escuela juntos', "Let's build the school together", "Construisons l'école ensemble")}
        subtitle={L(
          'Oliver Academy es de código abierto y tiene mucho por pulir. Si quieres que aprender sea libre, hay un lugar para ti, sepas lo que sepas.',
          'Oliver Academy is open source and has a lot left to polish. If you want learning to be free, there is a place for you, whatever you know.',
          'Oliver Academy est open source et il reste beaucoup à peaufiner. Si vous voulez un apprentissage libre, il y a une place pour vous.',
        )}
      >
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <RepoButton variant="primary" path="/blob/main/CONTRIBUTING.md">📖 {L('Guía para contribuir', 'Contributing guide', 'Guide de contribution')}</RepoButton>
          <RepoButton path="/issues">🐛 {L('Ver issues', 'View issues', 'Voir les issues')}</RepoButton>
        </div>
      </PageHero>

      <Section>
        <SectionTitle title={L('¿Quién nos hace falta?', 'Who do we need?', 'Qui cherchons-nous ?')} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {roles().map((r) => <Card key={r.title} icon={r.icon} title={r.title}>{r.text}</Card>)}
        </div>
      </Section>

      <Section className="!pt-0">
        <SectionTitle title={L('Cómo empezar', 'How to start', 'Comment commencer')} />
        <ol className="mx-auto grid max-w-4xl gap-4 md:grid-cols-2">
          {steps().map(([k, v], i) => (
            <li key={k} className="flex gap-4 rounded-2xl border border-border bg-surface p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-extrabold text-background">{i + 1}</span>
              <div>
                <h3 className="font-bold">{k}</h3>
                <p className="text-sm text-text-muted">{v}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section className="!pt-0">
        <div className="grid gap-8 rounded-3xl border border-border bg-surface p-8 md:grid-cols-2 md:p-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{L('Buenos primeros aportes', 'Good first contributions', 'Bonnes premières contributions')}</p>
            <h2 className="mt-2 text-2xl font-extrabold">{L('Sin miedo a empezar', 'No fear of starting', 'Sans crainte de commencer')}</h2>
            <p className="mt-3 text-text-muted">
              {L('Esto es una escuela: se pregunta sin miedo y se corrige con amabilidad. Nadie nace sabiendo.', 'This is a school: questions are welcome and corrections come kindly. Nobody is born knowing.', 'Ici, on pose des questions sans crainte et on corrige avec bienveillance.')}
            </p>
          </div>
          <ul className="space-y-2.5 text-sm">
            {firsts().map((f) => (
              <li key={f} className="flex gap-2 rounded-xl border border-border bg-background/60 px-4 py-3"><span className="text-primary">✔</span><span>{f}</span></li>
            ))}
          </ul>
        </div>
      </Section>

      <Section className="!pt-0">
        <SectionTitle
          eyebrow={L('Nuestros principios', 'Our principles', 'Nos principes')}
          title={L('Lo que pedimos a quien colabora', 'What we ask of contributors', 'Ce que nous demandons')}
        />
        <div className="grid gap-5 md:grid-cols-3">
          <Card icon="🆓" title={L('El aprendizaje es libre', 'Learning is free', "L'apprentissage est libre")}>
            {L('No se levantan muros de pago para aprender. El apoyo económico es bienvenido si respeta esta idea.', 'No paywalls to learn. Financial support is welcome if it respects this idea.', 'Pas de paywall pour apprendre. Le soutien financier est bienvenu s’il respecte cette idée.')}
          </Card>
          <Card icon="🛡️" title={L('Se cuida a los menores', 'Minors are protected', 'Les mineurs sont protégés')}>
            {L('Privacidad y seguridad primero. Ninguna función se publica si pone en riesgo datos de niños.', 'Privacy and security first. No feature ships if it puts children’s data at risk.', 'Vie privée et sécurité d’abord.')}
          </Card>
          <Card icon="📜" title={L('Licencias claras', 'Clear licenses', 'Licences claires')}>
            {L('Solo se sube lo propio o lo que tenga licencia que permita redistribuirlo, con su crédito.', 'Only your own work or work with a license that allows redistribution, with credit.', 'Seulement votre travail ou ce qui est redistribuable, avec crédit.')}
          </Card>
        </div>
      </Section>

      <Section className="!pt-0 !pb-24">
        <div className="rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/15 via-surface to-[#34d399]/10 p-10 text-center">
          <h2 className="text-3xl font-extrabold">{L('¿Hablamos?', 'Shall we talk?', 'On en parle ?')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-text-muted">
            {L(
              'Mientras abrimos el repositorio, crea tu cuenta y preséntate en el Foro de la academia: cuéntanos qué sabes hacer y en qué te gustaría ayudar.',
              'While we open the repository, create your account and introduce yourself in the academy Forum: tell us what you can do and where you would like to help.',
              "En attendant l'ouverture du dépôt, créez votre compte et présentez-vous sur le Forum : dites-nous ce que vous savez faire.",
            )}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/crear-cuenta"><Button className="px-8 py-3">{L('Crear cuenta gratis', 'Create a free account', 'Créer un compte gratuit')}</Button></Link>
            <RepoButton path="/discussions">💬 {L('Discusiones', 'Discussions', 'Discussions')}</RepoButton>
          </div>
        </div>
      </Section>
    </PublicLayout>
  )
}
