import { useMemo, useState, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import Button from '../shared/Button'
import MascotMesh from '../mascot/MascotMesh'
import PublicLayout from './PublicLayout'
import { PageHero, Section, SectionTitle } from './ui'
import { L } from './L'
import courses from '../../data/courses.json'
import { MASCOTS } from '../../data/mascotRegistry'
import { getCategoryMeta } from '../../data/categoryMeta'
import { localizeCourseCatalog } from '../../data/courseCatalogTranslations'
import { useLocaleStore } from '../../i18n'

// ───────── Terminal de práctica (autónoma: sin cuenta, sin guardar nada) ─────────
const steps = () => [
  {
    ask: L('Empieza un proyecto nuevo con Git. Escribe: git init', 'Start a new project with Git. Type: git init', 'Démarrez un projet avec Git. Tapez : git init'),
    re: /^git\s+init$/i,
    out: 'Initialized empty Git repository in ./.git/',
    ok: L('Creaste un repositorio: Git ya vigila esta carpeta.', 'You created a repository: Git now watches this folder.', 'Dépôt créé : Git surveille ce dossier.'),
    hint: L('Pista: son dos palabras, «git» y «init».', 'Hint: two words, “git” and “init”.', 'Indice : deux mots, « git » et « init ».'),
  },
  {
    ask: L('Prepara todos los archivos para guardarlos. Escribe: git add .', 'Stage every file to be saved. Type: git add .', 'Préparez tous les fichiers. Tapez : git add .'),
    re: /^git\s+add\s+(\.|-A|--all)$/i,
    out: '',
    ok: L('Los archivos quedaron en el «área de preparación».', 'Your files are in the “staging area”.', 'Fichiers dans la « zone de préparation ».'),
    hint: L('Pista: no olvides el punto al final: git add .', 'Hint: do not forget the dot: git add .', 'Indice : n’oubliez pas le point : git add .'),
  },
  {
    ask: L('Guarda tu primer punto en la historia. Escribe: git commit -m "mi primer commit"', 'Save your first point in history. Type: git commit -m "my first commit"', 'Sauvegardez votre premier point. Tapez : git commit -m "mon premier commit"'),
    re: /^git\s+commit\s+-m\s+(".+"|'.+')$/i,
    out: '[main (root-commit) 3f2a91c] first commit\n 1 file changed, 12 insertions(+)',
    ok: L('¡Listo! Acabas de hacer tu primer commit.', 'Done! You just made your first commit.', 'Fait ! Vous venez de faire votre premier commit.'),
    hint: L('Pista: git commit -m "texto entre comillas"', 'Hint: git commit -m "text in quotes"', 'Indice : git commit -m "texte entre guillemets"'),
  },
]

function MiniTerminal() {
  const list = useMemo(() => steps(), [])
  const [i, setI] = useState(0)
  const [value, setValue] = useState('')
  const [log, setLog] = useState([])
  const [hint, setHint] = useState(null)
  const done = i >= list.length

  const run = () => {
    const cmd = value.trim()
    if (!cmd || done) return
    const s = list[i]
    if (!s.re.test(cmd)) { setHint(s.hint); return }
    setLog((l) => [...l, { cmd, out: s.out, ok: s.ok }])
    setHint(null); setValue(''); setI(i + 1)
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-500/40 bg-black/95 font-mono text-sm text-emerald-400 shadow-xl">
      <div className="flex items-center justify-between border-b border-emerald-500/30 px-4 py-2">
        <span className="font-semibold">⌨️ {L('Practica Git', 'Practice Git', 'Pratiquez Git')}</span>
        <span className="text-[10px] text-emerald-700">{Math.min(i + 1, list.length)}/{list.length}</span>
      </div>
      <div className="space-y-3 px-4 py-4">
        {log.map((l, k) => (
          <div key={k} className="space-y-1">
            <p className="text-emerald-400/60">$ {l.cmd}</p>
            {l.out && <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-emerald-200/80">{l.out}</pre>}
            <p className="text-emerald-300">✅ {l.ok}</p>
          </div>
        ))}
        {done ? (
          <div className="space-y-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 font-sans">
            <p className="font-bold text-emerald-300">🎉 {L('¡Completaste la mini-clase!', 'You finished the mini-lesson!', 'Mini-leçon terminée !')}</p>
            <p className="text-text-muted">{L('En la academia hay un curso completo de Git y GitHub, con más práctica y su propio simulador.', 'The academy has a full Git and GitHub course, with more practice and its own simulator.', 'L’académie propose un cours complet Git et GitHub.')}</p>
            <div className="flex flex-wrap gap-2">
              <Link to="/crear-cuenta"><Button className="px-5 py-2 text-sm">{L('Crear cuenta y seguir', 'Sign up and continue', 'Créer un compte et continuer')}</Button></Link>
              <button type="button" onClick={() => { setI(0); setLog([]) }} className="rounded-lg border border-border px-4 py-2 text-sm text-text hover:bg-surface-hover">{L('Repetir', 'Repeat', 'Recommencer')}</button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-emerald-300">{list[i].ask}</p>
            <div className="flex items-center gap-2 rounded border border-emerald-500/30 bg-[#001a08] px-3 py-2">
              <span className="text-emerald-600">$</span>
              <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); run() } }}
                spellCheck={false}
                autoCapitalize="off"
                aria-label={L('Escribe el comando', 'Type the command', 'Tapez la commande')}
                className="flex-1 bg-transparent text-base text-emerald-400 outline-none placeholder:text-emerald-800"
                placeholder="git …"
              />
            </div>
            {hint && <p className="text-amber-400">💡 {hint}</p>}
            <button type="button" onClick={run} className="w-full rounded-lg bg-emerald-600 py-2 text-sm font-bold text-black transition hover:bg-emerald-500 active:scale-95">
              ▶ {L('Ejecutar', 'Run', 'Exécuter')}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

// ───────── Mascotas 3D ─────────
const PETS = MASCOTS.filter((m) => m.modelPath || m.id === 8)

function PetPicker() {
  const [id, setId] = useState(8)
  const pet = PETS.find((m) => m.id === id) ?? PETS[0]
  return (
    <div className="grid items-center gap-6 md:grid-cols-[0.9fr_1.1fr]">
      <div className="aspect-square overflow-hidden rounded-3xl border border-border bg-surface shadow-xl">
        <Canvas key={pet.id} camera={{ position: [0, 0, 3.5], fov: 45 }}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[3, 4, 3]} intensity={1.3} />
          <Suspense fallback={null}>
            <MascotMesh mascot={pet} />
          </Suspense>
        </Canvas>
      </div>
      <div>
        <h3 className="text-2xl font-extrabold">{pet.icon ?? '🐾'} {pet.name}</h3>
        <p className="mt-2 text-text-muted">
          {L('Cada estudiante elige su compañera. Te acompaña en las lecciones, responde dudas y celebra cuando avanzas. Elige una para verla:', 'Every student picks a companion. It goes with you through lessons, answers questions and cheers when you progress. Pick one to see it:', 'Chaque élève choisit sa compagne. Elle vous accompagne, répond à vos questions et fête vos progrès. Choisissez-en une :')}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {PETS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setId(m.id)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${m.id === pet.id ? 'border-primary bg-primary/15 text-primary' : 'border-border bg-surface text-text-muted hover:text-text'}`}
            >
              {m.icon ?? '🐾'} {m.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ───────── Catálogo ─────────
const PAGE = 18
const DIFF = {
  principiante: { es: 'Principiante', en: 'Beginner', fr: 'Débutant' },
  intermedio: { es: 'Intermedio', en: 'Intermediate', fr: 'Intermédiaire' },
  avanzado: { es: 'Avanzado', en: 'Advanced', fr: 'Avancé' },
}

function Catalog() {
  const lang = useLocaleStore.getState().lang
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [shown, setShown] = useState(PAGE)

  const all = useMemo(() => courses.filter((c) => !c.locked).map((c) => localizeCourseCatalog(c, lang)), [lang])
  const cats = useMemo(() => {
    const m = new Map()
    all.forEach((c) => m.set(c.category, (m.get(c.category) ?? 0) + 1))
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [all])
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return all.filter((c) => (cat === 'all' || c.category === cat) && (!t || `${c.title} ${c.description} ${c.category}`.toLowerCase().includes(t)))
  }, [all, q, cat])

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3">
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setShown(PAGE) }}
          placeholder={L('Buscar un curso…', 'Search a course…', 'Rechercher un cours…')}
          aria-label={L('Buscar un curso', 'Search a course', 'Rechercher un cours')}
          className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-base text-text outline-none focus:border-primary"
        />
        <div className="flex flex-wrap gap-2">
          {[['all', all.length], ...cats.slice(0, 12)].map(([c, n]) => (
            <button
              key={c}
              type="button"
              onClick={() => { setCat(c); setShown(PAGE) }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${cat === c ? 'border-primary bg-primary/15 text-primary' : 'border-border bg-surface text-text-muted hover:text-text'}`}
            >
              {c === 'all' ? L('Todos', 'All', 'Tous') : `${getCategoryMeta(c).icon} ${c}`} · {n}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.slice(0, shown).map((c) => (
          <article key={c.id} className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-primary/40">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl" style={{ background: `${c.color ?? '#f97316'}22` }}>{c.icon}</span>
              <div className="min-w-0">
                <h3 className="font-bold leading-snug">{c.title}</h3>
                <p className="truncate text-xs text-text-muted">{c.category}{c.difficulty ? ` · ${DIFF[c.difficulty]?.[lang] ?? DIFF[c.difficulty]?.es ?? c.difficulty}` : ''}</p>
              </div>
            </div>
            <p className="line-clamp-3 text-sm text-text-muted">{c.description}</p>
          </article>
        ))}
      </div>

      {list.length === 0 && (
        <p className="py-10 text-center text-text-muted">{L('No encontramos cursos con eso. Prueba otra palabra.', 'No courses match that. Try another word.', 'Aucun cours trouvé. Essayez un autre mot.')}</p>
      )}

      <div className="mt-8 flex flex-col items-center gap-3">
        {shown < list.length && (
          <button type="button" onClick={() => setShown((s) => s + PAGE)} className="rounded-lg border border-border bg-surface px-6 py-3 font-semibold hover:bg-surface-hover">
            {L('Mostrar más', 'Show more', 'Afficher plus')} ({list.length - shown})
          </button>
        )}
        <Link to="/crear-cuenta"><Button className="px-8 py-3">{L('Registrarme para empezar cualquiera', 'Sign up to start any of them', 'S’inscrire pour commencer')}</Button></Link>
      </div>
    </div>
  )
}

export default function DemoPage() {
  const quick = [
    ['#carrera', '🏎️', L('Carreras', 'Racing', 'Courses')],
    ['#terminal', '⌨️', L('Terminal', 'Terminal', 'Terminal')],
    ['#mascotas', '🐱', L('Mascotas', 'Pets', 'Mascottes')],
    ['#cursos', '📚', L('Cursos', 'Courses', 'Cours')],
  ]
  return (
    <PublicLayout>
      <PageHero
        eyebrow={L('Sin registrarte', 'No sign-up needed', 'Sans inscription')}
        title={L('Pruébalo ahora', 'Try it now', 'Essayez maintenant')}
        subtitle={L(
          'No te pedimos nada para que veas cómo es. Juega, practica y mira el catálogo completo. Cuando quieras guardar tu progreso, te registras.',
          'We ask for nothing so you can see what it is like. Play, practice and browse the full catalog. When you want to save your progress, sign up.',
          "Rien à fournir pour voir comment c'est. Jouez, pratiquez, parcourez le catalogue. Inscrivez-vous pour sauvegarder votre progression.",
        )}
      >
        <nav className="mt-2 flex flex-wrap justify-center gap-2" aria-label="Demos">
          {quick.map(([href, icon, label]) => (
            <a key={href} href={href} className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold hover:border-primary/50 hover:text-primary">{icon} {label}</a>
          ))}
        </nav>
      </PageHero>

      <Section id="carrera">
        <div className="relative overflow-hidden rounded-3xl border border-primary/40 bg-gradient-to-br from-[#7c3aed]/20 via-surface to-primary/15 p-8 md:p-12">
          <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-primary/25 blur-3xl" />
          <div className="relative grid items-center gap-6 md:grid-cols-[1.3fr_0.7fr]">
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{L('Juego 3D', '3D game', 'Jeu 3D')}</p>
              <h2 className="text-3xl font-extrabold md:text-4xl">🏎️ Oliver Racing</h2>
              <p className="text-text-muted">
                {L(
                  'Corre por pistas 3D y, en cada bifurcación, responde para elegir el camino. Vehículos, pilotos, modo contra IA y velocidades de hasta 1000 km/h. Aprende jugando.',
                  'Race through 3D tracks and answer at every fork to choose your path. Vehicles, pilots, a mode against AI and speeds up to 1000 km/h. Learn by playing.',
                  'Courez sur des pistes 3D et répondez à chaque bifurcation pour choisir votre chemin. Jusqu’à 1000 km/h.',
                )}
              </p>
              <Link to="/carrera" className="w-fit"><Button className="px-8 py-4 text-lg shadow-lg shadow-primary/25">{L('¡A correr!', 'Let’s race!', 'En piste !')}</Button></Link>
            </div>
            <div className="text-center text-8xl" aria-hidden="true">🏁</div>
          </div>
        </div>
      </Section>

      <Section id="terminal" className="!pt-0">
        <SectionTitle
          eyebrow={L('Mini-clase interactiva', 'Interactive mini-lesson', 'Mini-leçon interactive')}
          title={L('Escribe tus primeros comandos de Git', 'Type your first Git commands', 'Tapez vos premières commandes Git')}
          subtitle={L('Así son las clases prácticas: haces, recibes pistas y avanzas.', 'This is how hands-on lessons feel: you do, get hints and move on.', 'Voici les leçons pratiques : vous faites, vous avez des indices, vous avancez.')}
        />
        <div className="mx-auto max-w-2xl"><MiniTerminal /></div>
      </Section>

      <Section id="mascotas" className="!pt-0">
        <SectionTitle
          eyebrow={L('Tu compañera de estudio', 'Your study companion', 'Votre compagne d\u2019étude')}
          title={L('Conoce a las mascotas', 'Meet the pets', 'Rencontrez les mascottes')}
        />
        <PetPicker />
      </Section>

      <Section id="cursos" className="!pt-0 !pb-24">
        <SectionTitle
          eyebrow={L('Catálogo abierto', 'Open catalog', 'Catalogue ouvert')}
          title={L('Explora los cursos disponibles', 'Explore the available courses', 'Explorez les cours disponibles')}
          subtitle={L('Todo esto te espera al registrarte, gratis.', 'All of this awaits you when you sign up, for free.', 'Tout cela vous attend à l’inscription, gratuitement.')}
        />
        <Catalog />
      </Section>
    </PublicLayout>
  )
}
