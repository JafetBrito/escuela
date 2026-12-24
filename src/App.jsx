/**
 * ============================================================================
 * 🗺️ ENRUTADOR PRINCIPAL Y CORAZÓN DE LA APP (App.jsx)
 * ============================================================================
 * Este archivo es una joya arquitectónica. No es solo un archivo de rutas, 
 * es el "Controlador de Tráfico" y el principal responsable del rendimiento 
 * inicial de la plataforma.
 * * 🏗️ PATRONES DE ARQUITECTURA APLICADOS AQUÍ:
 * 1. CODE SPLITTING (Carga Diferida): La técnica más importante del frontend.
 * 2. GLOBAL OVERLAYS: Componentes que "flotan" sobre toda la aplicación.
 * 3. ROUTE GUARDS: Protección centralizada de rutas.
 * ============================================================================
 */

import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import LocalizedRouter from './i18n/LocalizedRouter'
import LandingPage from './components/landing/LandingPage'
import PrivacyPage from './components/legal/PrivacyPage'
import TermsPage from './components/legal/TermsPage'
import CreateAccountPage from './components/checkout/CreateAccountPage'
import LoginPage from './components/auth/LoginPage'
import PortalPage from './components/portal/PortalPage'
import DashboardPage from './components/dashboard/DashboardPage'
import SchoolPage from './components/dashboard/SchoolPage'
import LanguageSyllabusPage from './components/dashboard/LanguageSyllabusPage'
import AcademiaIdiomasPage from './components/dashboard/AcademiaIdiomasPage'
import AcademiaIAPage from './components/dashboard/AcademiaIAPage'
import AcademiaMedicinaPage from './components/dashboard/AcademiaMedicinaPage'
import AcademiaLinuxPage from './components/dashboard/AcademiaLinuxPage'
import WorldMapPage from './components/vr/WorldMapPage'
import AcademiaFilosofiaPage from './components/dashboard/AcademiaFilosofiaPage'
import AcademiaChinaPage from './components/dashboard/AcademiaChinaPage'
import MainCategoryPage from './components/dashboard/MainCategoryPage'
import AcademiasPage from './components/dashboard/AcademiasPage'
import ShopPage from './components/shop/ShopPage'
import SettingsPage from './components/settings/SettingsPage'
import GamesPage from './components/games/GamesPage'
import GamePlayerPage from './components/games/GamePlayerPage'
import ChatsPage from './components/chats/ChatsPage'
import AchievementsPage from './components/achievements/AchievementsPage'
import ProtectedRoute from './components/shared/ProtectedRoute'
import DesktopGame from './components/appShell/DesktopGame'
import AchievementWatcher from './components/achievements/AchievementWatcher'
import AchievementToast from './components/achievements/AchievementToast'
import LevelUpAnnouncer from './components/shared/LevelUpAnnouncer'
import TextSelectionMenu from './components/shared/TextSelectionMenu'
import DevToolsPanel from './components/shared/DevToolsPanel'
import AiCredentialsLoader from './components/shared/AiCredentialsLoader'
import BirthdayModal from './components/shared/BirthdayModal'
import { useLibraryStore } from './stores/useLibraryStore'
import { useSyncStatusStore } from './stores/useSyncStatusStore'
import { useSwUpdateStore } from './stores/useSwUpdateStore'
import { useHolidayStore } from './stores/useHolidayStore'
import { useThemedWeekStore } from './stores/useThemedWeekStore'
import { useBannedWordsStore } from './stores/useBannedWordsStore'
import { useVrStreamStore } from './stores/useVrStreamStore'
import SitePresence from './components/shared/SitePresence'
import SocialRedirector from './components/shared/SocialRedirector'
import { useDayNightStore } from './stores/useDayNightStore'
import { useCourseContentStore } from './stores/useCourseContentStore'
import { useTutorialContentStore } from './stores/useTutorialContentStore'
import { useRoadmapContentStore } from './stores/useRoadmapContentStore'
import { useEffect } from 'react'

/**
 * 📦 CODE SPLITTING (CARGA DIFERIDA)
 * ----------------------------------------------------------------------------
 * REGLA DE RENDIMIENTO: Nunca importes componentes pesados de forma normal 
 * si el usuario no los va a ver en los primeros 3 segundos de entrar a la app.
 * * - Three.js / React Three Fiber (Mascota, VR): Pesa muchísimo. Se carga solo si entran a /mascota o /vr.
 * - Epub.js (Lector de libros): Se carga solo si abren la biblioteca.
 * - LearningInterface: Contiene el reproductor de video pesado.
 * * Gracias a `lazy()`, el código de la Landing Page y el Login carga en milisegundos 
 * porque Webpack/Vite empaqueta estos archivos pesados en "chunks" separados.
 */
const LearningInterface = lazy(() => import('./components/learning/LearningInterface'))
const CourseRoadmapPage = lazy(() => import('./components/learning/CourseRoadmapPage'))
const MascotHomePage = lazy(() => import('./components/mascot/MascotHomePage'))
const LibraryPage = lazy(() => import('./components/library/LibraryPage'))
const PlazaAtmosferica = lazy(() => import('./components/vr/lookdev/PlazaAtmosferica'))
const CampusEditor = lazy(() => import('./components/vr/campus/CampusEditor'))
const HubPage = lazy(() => import('./components/hub/HubPage'))
const OrangeCatProcDemo = lazy(() => import('./components/mascot/OrangeCatProcDemo'))
const ItemDbPage = lazy(() => import('./components/items/ItemDbPage'))
const RacingDemo = lazy(() => import('./components/racing/RacingDemo'))
const ProjectPage = lazy(() => import('./components/open/ProjectPage'))
const DownloadPage = lazy(() => import('./components/open/DownloadPage'))
const DemoPage = lazy(() => import('./components/open/DemoPage'))
const ContributePage = lazy(() => import('./components/open/ContributePage'))
const RacingEditor = lazy(() => import('./components/racing/RacingEditor'))
// En el celular el mundo VR no vale la pena: la entrada principal lleva al Hub (mascota + perfil). El resto de rutas /vr/* no cambia.
const isPhone = () => window.matchMedia('(max-width: 767px)').matches && window.matchMedia('(pointer: coarse)').matches
const BookshelfPage = lazy(() => import('./components/library/BookshelfPage'))
const BlogPage = lazy(() => import('./components/blog/BlogPage'))
const BlogPostPage = lazy(() => import('./components/blog/BlogPostPage'))
const EpubReaderPage = lazy(() => import('./components/library/EpubReaderPage'))
const VRPage = lazy(() => import('./components/vr/VRPage'))
const VrArbol      = lazy(() => import('./components/vr/VrArbol'))
const VrCueva      = lazy(() => import('./components/vr/VrCueva'))
const AdminSetupPage = lazy(() => import('./components/admin/AdminSetupPage'))
const FlipbookTestPage = lazy(() => import('./components/admin/FlipbookTestPage'))
const ArenaPage = lazy(() => import('./components/arena/ArenaPage'))
const BookReaderModal = lazy(() => import('./components/library/BookReaderModal'))
const MissionsBoardPage = lazy(() => import('./components/missions/MissionsBoardPage'))
const ProgressPage = lazy(() => import('./components/dashboard/ProgressPage'))
const NotesPage = lazy(() => import('./components/notes/NotesPage'))
const FriendsPage = lazy(() => import('./components/friends/FriendsPage'))
const MailboxPage = lazy(() => import('./components/mailbox/MailboxPage'))
const ForoPage = lazy(() => import('./components/forum/ForoPage'))
const SkillTreePage = lazy(() => import('./components/skills/SkillTreePage'))
const MemeSharePage = lazy(() => import('./components/memes/MemeSharePage'))
const RecruiterEntryPage = lazy(() => import('./components/auth/RecruiterEntryPage'))
const AdminRecruitersPage = lazy(() => import('./components/admin/AdminRecruitersPage'))
const ToolsPage = lazy(() => import('./components/tools/ToolsPage'))
const TasksPage = lazy(() => import('./components/tasks/TasksPage'))
const TaskDetailPage = lazy(() => import('./components/tasks/TaskDetailPage'))
const AdminTasksPage = lazy(() => import('./components/admin/AdminTasksPage'))
const AdminAgeProfilesPage = lazy(() => import('./components/admin/AdminAgeProfilesPage'))
const AdminDashboardPage = lazy(() => import('./components/admin/AdminDashboardPage'))
const AdminStudentDetailPage = lazy(() => import('./components/admin/AdminStudentDetailPage'))
const AdminCommandsPage = lazy(() => import('./components/admin/AdminCommandsPage'))
const ProjectsPage = lazy(() => import('./components/projects/ProjectsPage'))
const ProjectDetailPage = lazy(() => import('./components/projects/ProjectDetailPage'))
const AdminProjectsPage = lazy(() => import('./components/admin/AdminProjectsPage'))
const AdminLiveClassesPage = lazy(() => import('./components/admin/AdminLiveClassesPage'))
const MyClassesPage = lazy(() => import('./components/liveclass/MyClassesPage'))
const ClassSummaryPage = lazy(() => import('./components/liveclass/ClassSummaryPage'))
const AdminExamsPage = lazy(() => import('./components/admin/AdminExamsPage'))
const AdminCoursesPage = lazy(() => import('./components/admin/AdminCoursesPage'))
const AdminOracleReviewPage = lazy(() => import('./components/admin/AdminOracleReviewPage'))
const AdminTeachersPage = lazy(() => import('./components/admin/AdminTeachersPage'))
const AdminEmailsPage = lazy(() => import('./components/admin/AdminEmailsPage'))
const AdminAiSettingsPage = lazy(() => import('./components/admin/AdminAiSettingsPage'))
const PublicProfilePage = lazy(() => import('./components/public/PublicProfilePage'))
const ThemedWeekPage = lazy(() => import('./components/dashboard/ThemedWeekPage'))
const TeacherAcademyPage = lazy(() => import('./components/teacher/TeacherAcademyPage'))
const TeacherLiveClassesPage = lazy(() => import('./components/teacher/TeacherLiveClassesPage'))
const HackerHallOfFamePage = lazy(() => import('./components/dashboard/HackerHallOfFamePage'))
const DirectorPage = lazy(() => import('./components/director/DirectorPage'))
const TeacherDashboardPage = lazy(() => import('./components/teacher/TeacherDashboardPage'))
const TeacherReflectionsPage = lazy(() => import('./components/teacher/TeacherReflectionsPage'))
const TeacherProfilePage = lazy(() => import('./components/teacher/TeacherProfilePage'))
const TeacherPublicProfilePage = lazy(() => import('./components/teacher/TeacherPublicProfilePage'))
const AdminTriviaPage = lazy(() => import('./components/admin/AdminTriviaPage'))
const ExamsPage = lazy(() => import('./components/exams/ExamsPage'))
const ExamPage = lazy(() => import('./components/exams/ExamPage'))
const PodcastsPage = lazy(() => import('./components/podcasts/PodcastsPage'))
const AdminPodcastsPage = lazy(() => import('./components/admin/AdminPodcastsPage'))
const SchedulePage = lazy(() => import('./components/liveclass/SchedulePage'))
const AvailableClassesPage = lazy(() => import('./components/liveclass/AvailableClassesPage'))
const OnlineClassPage = lazy(() => import('./components/onlineclass/OnlineClassPage'))
const AnnouncementsPage = lazy(() => import('./components/announcements/AnnouncementsPage'))
const World2dPage  = lazy(() => import('./components/world2d/World2dPage'))
const RolLobbyPage = lazy(() => import('./components/rol/RolLobbyPage'))
const RolGamePage  = lazy(() => import('./components/rol/RolGamePage'))
const GuiasPage    = lazy(() => import('./components/guides/GuiasPage'))
const IaToolsPage  = lazy(() => import('./components/ai/IaToolsPage'))
const GlossaryPage = lazy(() => import('./components/glossary/GlossaryPage'))
const SearchPage   = lazy(() => import('./components/search/SearchPage'))
const OraclePage   = lazy(() => import('./components/oracle/OraclePage'))
const TutorialsPage = lazy(() => import('./components/tutorials/TutorialsPage'))
const TutorialViewerPage = lazy(() => import('./components/tutorials/TutorialViewerPage'))
const AdminTutorialsPage = lazy(() => import('./components/admin/AdminTutorialsPage'))
const RoadmapsPage = lazy(() => import('./components/roadmaps/RoadmapsPage'))
const RoadmapViewerPage = lazy(() => import('./components/roadmaps/RoadmapViewerPage'))
const AdminRoadmapsPage = lazy(() => import('./components/admin/AdminRoadmapsPage'))

/**
 * Componente de respaldo visual (Fallback) que se muestra DURANTE 
 * la descarga de los "chunks" pesados mencionados arriba.
 */
function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-text-muted">
      Cargando…
    </div>
  )
}

// Antes solo el admin veía si un guardado a la nube fallaba (DevToolsPanel).
// Para todos los demás un fallo de RLS/columna faltante era invisible: el
// progreso simplemente "no se guardaba" sin ninguna pista de por qué.
function SyncErrorBanner() {
  const status = useSyncStatusStore((s) => s.status)
  const lastError = useSyncStatusStore((s) => s.lastError)
  if (status !== 'error') return null
  return (
    <div className="fixed bottom-3 left-1/2 z-[999] -translate-x-1/2 rounded-lg border border-danger/40 bg-danger/15 px-3 py-1.5 text-xs text-danger shadow-lg">
      ⚠️ No se pudo guardar tu progreso en la nube{lastError ? `: ${lastError}` : ''}
    </div>
  )
}

// El service worker acaba de detectar una versión nueva y va a recargar la
// página sola para aplicarla (ver onNeedRefresh en main.jsx, se auto-hace a
// los 4s) — antes eso pasaba en silencio o solo con un avisito chico; ahora
// es un popup real con botón para no esperar, y las instrucciones de borrar
// caché a mano por si la recarga automática no alcanza (celular con muy
// poca señal, un service worker viejo atascado de antes de que existiera
// este sistema, etc.) — pedido explícito: "las personas no saben borrar
// caché".
function UpdatingBanner() {
  const updating = useSwUpdateStore((s) => s.updating)
  const updateFn = useSwUpdateStore((s) => s.updateFn)
  if (!updating) return null
  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-primary/30 bg-surface p-5 text-center shadow-2xl">
        <p className="text-3xl">🔄</p>
        <p className="mt-2 font-extrabold text-text">Hay una versión nueva de Oliver Academy</p>
        <p className="mt-1 text-sm text-text-muted">Se va a actualizar sola en unos segundos.</p>
        <button
          type="button"
          onClick={() => updateFn?.()}
          className="mt-4 w-full rounded-lg bg-primary px-4 py-2 text-sm font-bold text-background hover:opacity-90"
        >
          Actualizar ahora
        </button>
        <details className="mt-3 text-left text-xs text-text-muted">
          <summary className="cursor-pointer select-none font-semibold">¿Sigue sin actualizarse? Borra la caché manualmente</summary>
          <ul className="mt-2 space-y-1.5 pl-1">
            <li>💻 Windows/Linux: <strong>Ctrl + Shift + R</strong></li>
            <li>💻 Mac: <strong>Cmd + Shift + R</strong></li>
            <li>📱 Celular: abre los ajustes de tu navegador → Privacidad → Borrar datos de navegación → marca "imágenes y archivos en caché"</li>
          </ul>
        </details>
      </div>
    </div>
  )
}

export default function App() {
  const openBookId = useLibraryStore((s) => s.openBookId)
  // Load holiday theme + world hour/season/weather from Supabase so both are
  // applied everywhere and survive the admin's own reload, not just the live
  // in-VR broadcast (see useDayNightStore.persistWorldState).
  // La transmisión en vivo se revisa cada 45 s para que el aviso del Dashboard
  // aparezca/desaparezca sin recargar (dentro del campus llega en vivo por Realtime).
  useEffect(() => {
    const t = setInterval(() => useVrStreamStore.getState().load(), 45_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    useHolidayStore.getState().load()
    useThemedWeekStore.getState().load()
    useBannedWordsStore.getState().load()
    useVrStreamStore.getState().load()
    useDayNightStore.getState().load()
    useCourseContentStore.getState().fetchAll()
    useTutorialContentStore.getState().fetchAll()
    useRoadmapContentStore.getState().fetchAll()
  }, [])

  return (
    <LocalizedRouter>
      {/* 🌐 COMPONENTES GLOBALES (Fuera del sistema de Rutas)
        Al estar fuera de <Routes>, estos componentes NO se desmontan cuando 
        el usuario cambia de página. 
        - AchievementWatcher: Escucha los logros en segundo plano silenciosamente.
        - AchievementToast: Muestra las alertas pop-up de logros en cualquier pantalla.
      */}
      <AchievementWatcher />
      <AchievementToast />
      <LevelUpAnnouncer />
      <TextSelectionMenu />
      <DevToolsPanel />
      <AiCredentialsLoader />
      <SyncErrorBanner />
      <UpdatingBanner />
      <BirthdayModal />
      <SitePresence />
      <SocialRedirector />

      {/* 📖 MODAL GLOBAL DEL LECTOR
        Si el usuario abre un libro (openBookId existe), el lector se superpone 
        en la pantalla sin cambiar la URL actual. Usa Suspense porque el lector 
        (BookReaderModal) está lazy-loaded.
      */}
      {openBookId && (
        <Suspense fallback={null}>
          <BookReaderModal />
        </Suspense>
      )}

      {/* 🛣️ SISTEMA DE RUTAS */}
      <DesktopGame>
      <Routes>
        {/* === RUTAS PÚBLICAS (No requieren sesión) === */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/crear-cuenta" element={<CreateAccountPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/u/:slug" element={<Suspense fallback={<RouteFallback />}><PublicProfilePage /></Suspense>} />
        <Route path="/privacidad" element={<PrivacyPage />} />
        <Route path="/terminos" element={<TermsPage />} />
        {/* Páginas del proyecto abierto — las ve cualquiera, sin cuenta */}
        <Route path="/proyecto" element={<Suspense fallback={<RouteFallback />}><ProjectPage /></Suspense>} />
        <Route path="/descargar" element={<Suspense fallback={<RouteFallback />}><DownloadPage /></Suspense>} />
        <Route path="/demo" element={<Suspense fallback={<RouteFallback />}><DemoPage /></Suspense>} />
        <Route path="/colaborar" element={<Suspense fallback={<RouteFallback />}><ContributePage /></Suspense>} />
        <Route path="/unlock" element={<PortalPage />} />
        {/* Meme compartido — acceso público, sin login */}
        <Route path="/m/:memeId" element={
          <Suspense fallback={<RouteFallback />}>
            <MemeSharePage />
          </Suspense>
        } />
        {/* Enlace de reclutador — acceso público, sin login (ver useAuthStore.enterRecruiterMode) */}
        <Route path="/reclutador/:token" element={
          <Suspense fallback={<RouteFallback />}>
            <RecruiterEntryPage />
          </Suspense>
        } />

        <Route path="/admin-setup" element={
          <Suspense fallback={<RouteFallback />}>
            <AdminSetupPage />
          </Suspense>
        } />
        <Route path="/admin/flipbook-test" element={
          <Suspense fallback={<RouteFallback />}>
            <FlipbookTestPage />
          </Suspense>
        } />

        {/* === RUTAS PROTEGIDAS (Requieren sesión) === */}
        {/* NOTA DE ARQUITECTURA: <ProtectedRoute> es un "Route Guard".
          Su trabajo es verificar si hay una sesión activa. Si no la hay, 
          patea al usuario al /login ANTES de intentar renderizar la página interna,
          evitando que la app crashee por pedir datos de un usuario inexistente.
        */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/progreso"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <ProgressPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/escuela/:slug"
          element={
            <ProtectedRoute>
              <SchoolPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/academia-idiomas"
          element={
            <ProtectedRoute>
              <AcademiaIdiomasPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/academia-idiomas/:l2"
          element={
            <ProtectedRoute>
              <LanguageSyllabusPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/academia-ia"
          element={
            <ProtectedRoute>
              <AcademiaIAPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/academia-filosofia"
          element={
            <ProtectedRoute>
              <AcademiaFilosofiaPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/academia-medicina"
          element={
            <ProtectedRoute>
              <AcademiaMedicinaPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/academia-linux"
          element={
            <ProtectedRoute>
              <AcademiaLinuxPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/academia-china"
          element={
            <ProtectedRoute>
              <AcademiaChinaPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/escuela-categoria/:id"
          element={
            <ProtectedRoute>
              <MainCategoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/academias"
          element={
            <ProtectedRoute>
              <AcademiasPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/mascota"
          element={
            <ProtectedRoute blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <MascotHomePage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/tienda"
          element={
            <ProtectedRoute>
              <ShopPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/ajustes"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/amigos"
          element={
            <ProtectedRoute blockAgeProfiles={['kids']}>
              <Suspense fallback={<RouteFallback />}>
                <FriendsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/chats"
          element={
            <ProtectedRoute blockAgeProfiles={['kids']}>
              <ChatsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/buzon"
          element={
            <ProtectedRoute blockAgeProfiles={['kids']}>
              <Suspense fallback={<RouteFallback />}>
                <MailboxPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/foro"
          element={
            <ProtectedRoute blockAgeProfiles={['kids']}>
              <Suspense fallback={<RouteFallback />}>
                <ForoPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/biblioteca"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <LibraryPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/estanteria"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <BookshelfPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/blog"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <BlogPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/blog/:postId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <BlogPostPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/biblioteca/:bookId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <EpubReaderPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/misiones"
          element={
            <ProtectedRoute blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <MissionsBoardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/notas"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <NotesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/herramientas"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <ToolsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/mis-tareas"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <TasksPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/mis-tareas/:id"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <TaskDetailPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/tareas"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminTasksPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/perfiles-edad"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminAgeProfilesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminDashboardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/alumnos/:id"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminStudentDetailPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/comandos"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminCommandsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reclutadores"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminRecruitersPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/proyectos"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <ProjectsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/proyectos/:id"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <ProjectDetailPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/proyectos"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminProjectsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/clases"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminLiveClassesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/mis-clases"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <MyClassesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/mis-clases/:classId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <MyClassesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/examenes"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminExamsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/cursos"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminCoursesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/oraculo"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminOracleReviewPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/profesores"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminTeachersPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/correos"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminEmailsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/ia"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminAiSettingsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        {/* Rutas de profesor — las estáticas (reflexiones/perfil) van ANTES
            de la dinámica /profesor/:id para que React Router no confunda
            "reflexiones"/"perfil" con un :id (mismo criterio que
            /admin/alumnos/:id vs. el resto de /admin/*, que no colisionan
            porque ninguna otra ruta admin usa un segmento dinámico al mismo
            nivel). */}
        <Route
          path="/semana"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <ThemedWeekPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/salon-de-la-fama-hacker"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <HackerHallOfFamePage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/director"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <DirectorPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profesor"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <TeacherDashboardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profesor/clases"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <TeacherLiveClassesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profesor/academia"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <TeacherAcademyPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profesor/reflexiones"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <TeacherReflectionsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profesor/perfil"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <TeacherProfilePage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profesor/:id"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TeacherPublicProfilePage />
            </Suspense>
          }
        />
        <Route
          path="/admin/trivia"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminTriviaPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/examenes"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <ExamsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/examenes/:courseId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <ExamPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/podcasts"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <PodcastsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/podcasts"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminPodcastsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/mis-clases/:classId/resumen"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <ClassSummaryPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/horario"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <SchedulePage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/clases-disponibles"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AvailableClassesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/clase-online"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <OnlineClassPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/anuncios"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AnnouncementsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/arena"
          element={
            <ProtectedRoute blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <ArenaPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/mundo"
          element={
            <ProtectedRoute blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <World2dPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/rol"
          element={
            <ProtectedRoute blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <RolLobbyPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/rol/:roomId"
          element={
            <ProtectedRoute blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <RolGamePage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/guias"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <GuiasPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/ia"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <IaToolsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* === RUTAS DE REALIDAD VIRTUAL (Heavy 3D Load) === */}
        <Route
          path="/vr-templo"
          element={
            <ProtectedRoute blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VrArbol />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/vr"
          element={<Navigate to={isPhone() ? '/hub' : '/vr/plaza'} replace />}
        />
        {/* El mapa 3D viejo (campus.glb): ya no es la entrada; queda temporalmente aquí hasta mudar sus NPC y misiones al campus nuevo. */}
        <Route
          path="/vr/campus-clasico"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VRPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        {import.meta.env.DEV && <Route path="/dev/gato-proc" element={<Suspense fallback={<RouteFallback />}><OrangeCatProcDemo /></Suspense>} />}
        <Route
          path="/carrera/editor"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><RacingEditor /></Suspense>) : (
              <ProtectedRoute waitForCourses={false}>
                <Suspense fallback={<RouteFallback />}><RacingEditor /></Suspense>
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/carrera"
          element={<Suspense fallback={<RouteFallback />}><RacingDemo /></Suspense>}
        />
        <Route
          path="/db/items"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><ItemDbPage /></Suspense>) : (
              <ProtectedRoute>
                <Suspense fallback={<RouteFallback />}>
                  <ItemDbPage />
                </Suspense>
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/hub"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><HubPage /></Suspense>) : (
              <ProtectedRoute>
                <Suspense fallback={<RouteFallback />}>
                  <HubPage />
                </Suspense>
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/vr/plaza"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><VRPage plazaMode /></Suspense>) : (
              <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
                <Suspense fallback={<RouteFallback />}>
                  <VRPage plazaMode />
                </Suspense>
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/vr/campus"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><VRPage plazaMode campusMap="campus" /></Suspense>) : (
              <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
                <Suspense fallback={<RouteFallback />}>
                  <VRPage plazaMode campusMap="campus" />
                </Suspense>
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/vr/hospital"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><VRPage plazaMode campusMap="hospital" /></Suspense>) : (
              <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
                <Suspense fallback={<RouteFallback />}>
                  <VRPage plazaMode campusMap="hospital" />
                </Suspense>
              </ProtectedRoute>
            )
          }
        />
        {/* Santuario de los Caminos: el mapa del tutorial (sin requireTutorial: es justamente donde se hace) */}
        <Route
          path="/vr/santuario"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><VRPage plazaMode campusMap="santuario" /></Suspense>) : (
              <ProtectedRoute waitForCourses={false}>
                <Suspense fallback={<RouteFallback />}>
                  <VRPage plazaMode campusMap="santuario" />
                </Suspense>
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/vr/oficinas"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><VRPage plazaMode campusMap="oficinas" /></Suspense>) : (
              <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
                <Suspense fallback={<RouteFallback />}>
                  <VRPage plazaMode campusMap="oficinas" />
                </Suspense>
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/vr/caverna"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><VRPage plazaMode campusMap="caverna" /></Suspense>) : (
              <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
                <Suspense fallback={<RouteFallback />}>
                  <VRPage plazaMode campusMap="caverna" />
                </Suspense>
              </ProtectedRoute>
            )
          }
        />
        {/* Editor del campus (solo admin; en dev local queda abierto). Guarda en src/data/campusLayout.json */}
        <Route
          path="/vr/editor"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><CampusEditor /></Suspense>) : (
              <ProtectedRoute waitForCourses={false}>
                <Suspense fallback={<RouteFallback />}><CampusEditor /></Suspense>
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/vr/room"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VRPage roomMode />
              </Suspense>
            </ProtectedRoute>
          }
        />
        {/* Look-dev de la plaza (dirección de arte). En producción exige sesión; en dev local queda abierta para poder revisarla. */}
        <Route
          path="/vr/plaza-demo"
          element={
            import.meta.env.DEV ? (<Suspense fallback={<RouteFallback />}><PlazaAtmosferica /></Suspense>) : (
              <ProtectedRoute waitForCourses={false}>
                <Suspense fallback={<RouteFallback />}><PlazaAtmosferica /></Suspense>
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/vr/mapa"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <WorldMapPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/vr/anfiteatro"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VRPage anfiteatroMode />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/vr/cumpleanos"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VRPage birthdayMode />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/vr/salon"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VRPage classroomMode />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/vr/sala/:roomId"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VRPage watchRoomMode />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/vr/salon/:classId"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VRPage classroomMode />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/vr/pruebas"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VRPage testMode />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/vr/academia/:academyId"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VRPage testMode />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/vr/cueva-platon"
          element={
            <ProtectedRoute waitForCourses={false} requireTutorial blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <VrCueva />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* === RUTAS DE JUEGOS Y APRENDIZAJE === */}
        <Route
          path="/games"
          element={
            <ProtectedRoute blockAgeProfiles={['seniors']}>
              <GamesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/:gameId"
          element={
            <ProtectedRoute blockAgeProfiles={['seniors']}>
              <GamePlayerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/arbol"
          element={
            <ProtectedRoute blockAgeProfiles={['kids', 'seniors']}>
              <Suspense fallback={<RouteFallback />}>
                <SkillTreePage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/logros"
          element={
            <ProtectedRoute>
              <AchievementsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learn/:courseId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <CourseRoadmapPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/learn/:courseId/clase/:moduleId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <LearningInterface />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/cerebro"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <GlossaryPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/cerebro/:slug"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <GlossaryPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/buscar"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <SearchPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/oraculo"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <OraclePage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/tutoriales"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <TutorialsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/tutorial/:id"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <TutorialViewerPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/tutoriales"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminTutorialsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/roadmaps"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <RoadmapsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/roadmap/:id"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <RoadmapViewerPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/roadmaps"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AdminRoadmapsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
      </Routes>
      </DesktopGame>
    </LocalizedRouter>
  )
}

