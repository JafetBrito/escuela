// En la app de escritorio, el campus 3D es el juego (Godot) y no el de la web.
// En el navegador esto no hace nada.
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import ProtectedRoute from '../shared/ProtectedRoute'
import { supabase } from '../../services/supabase/client'
import { gameRoute } from './gameRoute'

export default function DesktopGame({ children }) {
  const { pathname } = useLocation()
  const [webChosen, setWebChosen] = useState(null)

  // El pase dura una hora: cuando la web lo renueva, el juego abierto recibe el nuevo.
  useEffect(() => {
    if (!window.__TAURI__ || !supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== 'TOKEN_REFRESHED') return
      setTimeout(() => window.__TAURI__.core.invoke('renew', { token: session.access_token }).catch(() => {}), 0)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  const target = window.__TAURI__ && pathname !== webChosen ? gameRoute(pathname) : null
  if (!target) return children
  // Mismas puertas que el 3D de la web: sesión iniciada y perfil de edad.
  return (
    <ProtectedRoute waitForCourses={false} blockAgeProfiles={['kids', 'seniors']}>
      <LaunchGame key={pathname} target={target} onWeb={() => setWebChosen(pathname)} />
    </ProtectedRoute>
  )
}

function LaunchGame({ target, onWeb }) {
  const navigate = useNavigate()
  const [status, setStatus] = useState('Abriendo el juego…')
  const started = useRef(false)

  const launch = async () => {
    setStatus('Abriendo el juego…')
    try {
      // Solo el pase temporal (caduca en una hora): el juego no recibe tu contraseña
      // ni el token que renueva la sesión.
      const { data } = (await supabase?.auth.getSession()) ?? { data: {} }
      await window.__TAURI__.core.invoke('play', { map: target.map, zone: target.zone, token: data.session?.access_token ?? null })
      setStatus('Listo: el juego está en su propia ventana, con tu cuenta.')
    } catch (error) {
      setStatus(String(error))
    }
  }

  useEffect(() => {
    if (started.current) return // StrictMode monta dos veces: no abrir dos juegos
    started.current = true
    launch()
  })

  const button = 'rounded-xl border border-border px-5 py-3 font-bold hover:opacity-80'
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center text-text">
      <p className="text-5xl">🎮</p>
      <p className="max-w-md text-lg">{status}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className={button} onClick={launch}>Ir al juego</button>
        <button type="button" className={button} onClick={() => navigate('/dashboard')}>Volver a la web</button>
        <button type="button" className={button} onClick={onWeb}>Ver el 3D anterior</button>
      </div>
    </div>
  )
}
