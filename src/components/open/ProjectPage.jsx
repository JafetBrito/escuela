import { Link } from 'react-router-dom'
import Button from '../shared/Button'
import PublicLayout from './PublicLayout'
import { PageHero, Section, SectionTitle, StatusChip, RepoButton, Card } from './ui'
import { roadmap, statusLabel } from './roadmap'
import { L } from './L'
import { PROJECT } from '../../config/project'

const faq = () => [
  {
    q: L('¿De verdad es gratis?', 'Is it really free?', 'Est-ce vraiment gratuit ?'),
    a: L(
      'Sí. Crear tu cuenta y entrar a los cursos no cuesta nada. Ya no se venden llaves por curso: el proyecto se sostiene con donaciones y financiación.',
      'Yes. Creating your account and taking the courses costs nothing. Per-course keys are no longer sold: the project is sustained by donations and funding.',
      'Oui. Créer un compte et suivre les cours est gratuit. Les clés par cours ne sont plus vendues : le projet vit de dons et de financements.',
    ),
  },
  {
    q: L('¿Qué significa AGPL-3.0 en la práctica?', 'What does AGPL-3.0 mean in practice?', 'Que signifie AGPL-3.0 en pratique ?'),
    a: L(
      'Puedes usar, estudiar y modificar el código. Si ofreces tu versión como servicio en internet, debes publicar tus cambios con la misma licencia. Así nadie puede cerrar el proyecto y vender lo que es de todos.',
      'You can use, study and modify the code. If you offer your version as an online service, you must publish your changes under the same license. That way nobody can close the project and sell what belongs to everyone.',
      "Vous pouvez utiliser, étudier et modifier le code. Si vous proposez votre version comme service en ligne, vous devez publier vos modifications sous la même licence.",
    ),
  },
  {
    q: L('¿Puedo usarlo en mi escuela o montar mi propia copia?', 'Can I use it in my school or host my own copy?', 'Puis-je l\u2019utiliser dans mon école ou héberger ma copie ?'),
    a: L(
      'Sí, esa es la idea. Necesitas tu propio proyecto de Supabase y seguir la guía del README. Cuéntanos cómo te va: tu experiencia mejora la guía para el siguiente.',
      'Yes, that is the idea. You need your own Supabase project and to follow the README guide. Tell us how it goes: your experience improves the guide for the next person.',
      "Oui, c'est l'idée. Il faut votre propre projet Supabase et le guide du README.",
    ),
  },
  {
    q: L('¿El contenido de los cursos también es abierto?', 'Is the course content open too?', 'Le contenu des cours est-il aussi ouvert ?'),
    a: L(
      'El código es AGPL. El contenido (cursos, imágenes, modelos 3D, libros) tiene su propia licencia y la estamos documentando, recurso por recurso. Lo que no podamos redistribuir con seguridad no se publica.',
      'The code is AGPL. The content (courses, images, 3D models, books) has its own license and we are documenting it, resource by resource. Anything we cannot safely redistribute is not published.',
      "Le code est sous AGPL. Le contenu (cours, images, modèles 3D, livres) a sa propre licence, documentée ressource par ressource.",
    ),
  },
  {
    q: L('¿Qué pasa con los niños y sus datos?', 'What about children and their data?', 'Et les enfants et leurs données ?'),
    a: L(
      'Las cuentas de menores las crea un padre o tutor y las aprueba un administrador antes de usarse. Revisamos las políticas de seguridad de la base de datos tabla por tabla y el informe, con sus pendientes, se publica junto al código para que cualquiera pueda comprobarlo.',
      'Minor accounts are created by a parent or guardian and approved by an administrator before use. We review the database security policies table by table and the report, pending items included, is published with the code so anyone can check it.',
      "Les comptes de mineurs sont créés par un parent ou tuteur et approuvés par un administrateur. Nous auditons la sécurité de la base de données table par table ; le rapport est publié avec le code.",
    ),
  },
  {
    q: L('¿Por qué un software aparte si ya existe la web?', 'Why a separate software if the web exists?', 'Pourquoi un logiciel si le web existe ?'),
    a: L(
      'La web seguirá siendo la puerta más fácil. El software es para lo que un navegador hace mal: editar video, crear cursos con IA, funcionar con poca conexión y, más adelante, programar con un motor de juegos y un lenguaje propio.',
      'The web will remain the easiest door. The software is for what a browser does poorly: editing video, creating courses with AI, working with little connectivity and, later, programming with a game engine and a language of our own.',
      "Le web reste la porte la plus simple. Le logiciel sert à ce que le navigateur fait mal : montage vidéo, cours avec IA, usage hors ligne.",
    ),
  },
]

export default function ProjectPage() {
  return (
    <PublicLayout>
      <PageHero
        eyebrow={L('🎉 Ahora somos Open Source', '🎉 We are now Open Source', '🎉 Nous sommes Open Source')}
        title={L('El proyecto', 'The project', 'Le projet')}
        subtitle={L(
          'Por qué abrimos Oliver Academy, qué significa y hacia dónde va.',
          'Why we opened Oliver Academy, what it means and where it is going.',
          "Pourquoi nous ouvrons Oliver Academy, ce que cela signifie et où nous allons.",
        )}
      >
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <Link to="/crear-cuenta"><Button className="px-8 py-3">{L('Crear cuenta gratis', 'Create a free account', 'Créer un compte gratuit')}</Button></Link>
          <RepoButton>⭐ {L('Ver el código', 'View the code', 'Voir le code')}</RepoButton>
        </div>
      </PageHero>

      {/* Manifiesto */}
      <Section>
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{L('Por qué', 'Why', 'Pourquoi')}</p>
          <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">
            {L('No vamos a hacernos ricos. Vamos a ayudar.', 'We will not get rich. We will help.', 'Nous ne nous enrichirons pas. Nous aiderons.')}
          </h2>
          <div className="mt-6 space-y-4 text-lg leading-relaxed text-text-muted">
            <p>
              {L(
                'Oliver Academy nació como una escuela que vendía acceso por llaves. Al crecer entendimos algo más importante: cuando el conocimiento se cierra, se queda fuera quien más lo necesita.',
                'Oliver Academy began as a school that sold access through keys. As it grew we understood something more important: when knowledge is locked away, the people who need it most are left out.',
                "Oliver Academy a commencé comme une école vendant l'accès par clés. En grandissant, nous avons compris que lorsque le savoir est fermé, ceux qui en ont le plus besoin restent dehors.",
              )}
            </p>
            <p>
              {L(
                'Por eso cambiamos de rumbo: el código queda abierto, el acceso es gratuito con solo registrarte, y quien comparta esta filosofía puede apoyarnos con donaciones y financiación. Abrir el proyecto también nos abre puertas: más personas aprendiendo, más tutores enseñando y más manos mejorando lo que tenemos, que es mucho y todavía tiene cosas por pulir.',
                'So we changed course: the code is open, access is free just by signing up, and anyone who shares this philosophy can back us with donations and funding. Opening the project also opens doors: more people learning, more tutors teaching and more hands improving what we have, which is a lot and still needs polish.',
                "Nous avons donc changé de cap : le code est ouvert, l'accès est gratuit sur simple inscription, et ceux qui partagent cette philosophie peuvent nous soutenir par des dons et des financements.",
              )}
            </p>
          </div>
        </div>
      </Section>

      {/* Qué es */}
      <Section className="!pt-0">
        <SectionTitle
          eyebrow={L('Qué incluye', 'What is inside', 'Ce que contient')}
          title={L('Una escuela completa, no un solo curso', 'A whole school, not a single course', 'Une école complète, pas un seul cours')}
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Card icon="📚" title={L('Cursos y academias', 'Courses and academies', 'Cours et académies')}>
            {L('Idiomas, IA, ciberseguridad, Linux, medicina, filosofía y mucho más, con lecciones, videos y exámenes.', 'Languages, AI, cybersecurity, Linux, medicine, philosophy and much more, with lessons, videos and exams.', 'Langues, IA, cybersécurité, Linux, médecine, philosophie… avec leçons, vidéos et examens.')}
          </Card>
          <Card icon="🌍" title={L('Mundos 3D', '3D worlds', 'Mondes 3D')}>
            {L('Un campus, un hospital escuela y santuarios para explorar con otros estudiantes.', 'A campus, a teaching hospital and sanctuaries to explore with other students.', 'Un campus, un hôpital-école et des sanctuaires à explorer.')}
          </Card>
          <Card icon="🎮" title={L('Juegos que enseñan', 'Games that teach', 'Jeux qui enseignent')}>
            {L('Carreras con preguntas, ajedrez en línea, trivia y retos de ciberseguridad.', 'Racing with questions, online chess, trivia and cybersecurity challenges.', 'Courses avec questions, échecs en ligne, quiz et défis de cybersécurité.')}
          </Card>
          <Card icon="🤖" title={L('Mascota IA', 'AI pet', 'Mascotte IA')}>
            {L('Una compañera 3D que responde dudas y te acompaña lección por lección.', 'A 3D companion that answers questions and walks with you lesson by lesson.', 'Une compagne 3D qui répond à vos questions.')}
          </Card>
          <Card icon="🧑‍🏫" title={L('Clases en vivo', 'Live classes', 'Classes en direct')}>
            {L('Tutores, tareas, calificaciones y clases con chat y resumen.', 'Tutors, assignments, grading and classes with chat and summaries.', 'Tuteurs, devoirs, notes et classes avec chat et résumé.')}
          </Card>
          <Card icon="🌐" title={L('Idiomas', 'Languages', 'Langues')}>
            {L('Interfaz en español, inglés y francés, y cursos para aprender idiomas desde el tuyo.', 'Interface in Spanish, English and French, plus courses to learn languages from your own.', 'Interface en espagnol, anglais et français, et cours de langues.')}
          </Card>
        </div>
      </Section>

      {/* Open source */}
      <Section className="!pt-0" id="licencia">
        <div className="grid gap-8 rounded-3xl border border-border bg-surface p-8 md:grid-cols-2 md:p-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{L('La licencia', 'The license', 'La licence')}</p>
            <h2 className="mt-2 text-3xl font-extrabold">AGPL-3.0</h2>
            <p className="mt-3 text-text-muted">
              {L(
                'Elegimos la licencia que protege la idea original: el código es de todos y los cambios vuelven a todos.',
                'We chose the license that protects the original idea: the code belongs to everyone and improvements go back to everyone.',
                "Nous avons choisi la licence qui protège l'idée d'origine : le code appartient à tous et les améliorations reviennent à tous.",
              )}
            </p>
          </div>
          <ul className="space-y-3 text-sm">
            {[
              [L('✅ Usar', '✅ Use', '✅ Utiliser'), L('Para aprender, enseñar o en tu propia escuela.', 'To learn, teach or in your own school.', 'Pour apprendre, enseigner ou dans votre école.')],
              [L('✅ Estudiar y modificar', '✅ Study and modify', '✅ Étudier et modifier'), L('Todo el código está a la vista.', 'All the code is in plain sight.', 'Tout le code est visible.')],
              [L('✅ Compartir', '✅ Share', '✅ Partager'), L('Puedes redistribuirlo con la misma licencia.', 'You may redistribute it under the same license.', 'Redistribuable sous la même licence.')],
              [L('🔁 Devolver', '🔁 Give back', '🔁 Rendre'), L('Si lo ofreces como servicio web, publicas tus cambios.', 'If you offer it as a web service, you publish your changes.', 'Si vous le proposez en ligne, vous publiez vos modifications.')],
              [L('⚠️ El contenido aparte', '⚠️ Content is separate', '⚠️ Le contenu à part'), L('Cursos, imágenes y modelos tienen su propia licencia.', 'Courses, images and models have their own license.', 'Cours, images et modèles ont leur propre licence.')],
            ].map(([k, v]) => (
              <li key={k} className="rounded-xl border border-border bg-background/60 px-4 py-3">
                <p className="font-bold">{k}</p>
                <p className="text-text-muted">{v}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* Financiación */}
      <Section className="!pt-0" id="financiacion">
        <SectionTitle
          eyebrow={L('Cómo nos sostenemos', 'How we sustain ourselves', 'Comment nous nous finançons')}
          title={L('Donaciones y financiación, con una condición', 'Donations and funding, with one condition', 'Dons et financement, avec une condition')}
          subtitle={L(
            'Aceptamos apoyo siempre que respete esta filosofía: el conocimiento sigue siendo libre y accesible.',
            'We accept support as long as it respects this philosophy: knowledge stays free and accessible.',
            'Nous acceptons tout soutien qui respecte cette philosophie : le savoir reste libre et accessible.',
          )}
        />
        <div className="mx-auto max-w-3xl rounded-2xl border border-primary/30 bg-primary/5 p-6 text-center">
          {PROJECT.funding ? (
            <a href={PROJECT.funding.url} target="_blank" rel="noopener noreferrer">
              <Button className="px-8 py-3">💛 {PROJECT.funding.label}</Button>
            </a>
          ) : (
            <p className="text-text-muted">
              {L(
                'Todavía no abrimos un canal de donaciones. Cuando exista, lo anunciaremos aquí y en la portada: sin intermediarios ocultos y con cuentas claras. Si quieres apoyar de otra forma, escríbenos desde ',
                'We have not opened a donation channel yet. When it exists we will announce it here and on the home page: no hidden middlemen, clear accounts. If you want to help another way, reach out through ',
                "Nous n'avons pas encore de canal de dons. Quand il existera, nous l'annoncerons ici. Pour aider autrement, contactez-nous via ",
              )}
              <Link to="/colaborar" className="font-semibold text-primary hover:underline">{L('Colaborar', 'Contribute', 'Contribuer')}</Link>.
            </p>
          )}
        </div>
      </Section>

      {/* Hoja de ruta */}
      <Section className="!pt-0" id="hoja-de-ruta">
        <SectionTitle
          eyebrow={L('Hacia dónde vamos', 'Where we are going', 'Où nous allons')}
          title={L('Hoja de ruta', 'Roadmap', 'Feuille de route')}
          subtitle={L('Una dirección, no una promesa de fechas. Esto es lo que existe y lo que viene.', 'A direction, not a promise of dates. This is what exists and what is next.', 'Une direction, pas une promesse de dates.')}
        />
        <ol className="mx-auto max-w-3xl space-y-4 border-l-2 border-border pl-6">
          {roadmap().map((r) => (
            <li key={r.id} className="relative rounded-2xl border border-border bg-surface p-5">
              <span className="absolute -left-[2.15rem] top-5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-border bg-background text-sm">{r.icon}</span>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">{r.title}</h3>
                <StatusChip kind={r.kind}>{statusLabel(r.kind)}</StatusChip>
              </div>
              <p className="text-sm text-text-muted">{r.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Tecnología */}
      <Section className="!pt-0">
        <SectionTitle
          eyebrow={L('Por dentro', 'Under the hood', 'Sous le capot')}
          title={L('Tecnología que cualquiera puede aprender', 'Technology anyone can learn', 'Une technologie accessible à tous')}
        />
        <div className="flex flex-wrap justify-center gap-2.5">
          {['React 19', 'Vite', 'three.js', 'React Three Fiber', 'Phaser', 'Supabase (Postgres + Auth + Realtime)', 'Zustand', 'Tailwind CSS', 'Remotion', 'PWA'].map((x) => (
            <span key={x} className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold">{x}</span>
          ))}
        </div>
      </Section>

      {/* FAQ */}
      <Section className="!pt-0" id="preguntas">
        <SectionTitle title={L('Preguntas frecuentes', 'Frequently asked questions', 'Questions fréquentes')} />
        <div className="mx-auto max-w-3xl space-y-3">
          {faq().map((f) => (
            <details key={f.q} className="group rounded-2xl border border-border bg-surface px-5 py-4 open:border-primary/40">
              <summary className="cursor-pointer list-none font-bold marker:hidden">
                <span className="mr-2 inline-block text-primary transition-transform group-open:rotate-90">▸</span>{f.q}
              </summary>
              <p className="mt-3 text-text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      <Section className="!pt-0 !pb-24">
        <div className="rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/15 via-surface to-[#34d399]/10 p-10 text-center">
          <h2 className="text-3xl font-extrabold">{L('Súmate', 'Join in', 'Rejoignez-nous')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-text-muted">
            {L('Aprende, enseña o ayuda a construirlo. Hay lugar para ti.', 'Learn, teach or help build it. There is room for you.', "Apprenez, enseignez ou aidez à le construire. Il y a une place pour vous.")}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/crear-cuenta"><Button className="px-8 py-3">{L('Crear cuenta gratis', 'Create a free account', 'Créer un compte gratuit')}</Button></Link>
            <Link to="/colaborar"><Button variant="secondary" className="px-8 py-3">{L('Colaborar', 'Contribute', 'Contribuer')}</Button></Link>
          </div>
        </div>
      </Section>
    </PublicLayout>
  )
}
