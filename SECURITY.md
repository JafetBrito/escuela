# Política de seguridad

Si encuentras una vulnerabilidad (acceso a datos de otros alumnos, saltarse las políticas RLS,
inyección, robo de sesión...), **no la publiques en un issue**. Avísanos en privado:

- Usa *Security → Report a vulnerability* en el repositorio de GitHub, o
- escribe al mantenedor por el contacto del sitio <https://jafetbrito.online>.

Respondemos lo antes posible y damos crédito si lo deseas.

## Qué es público por diseño

`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` viajan en el navegador de cualquier
instalación. No son secretos: la protección está en las políticas RLS de `supabase/`.
Cualquier otra clave (`service_role`, SMTP, claves de IA de otros) **nunca** debe estar en
el repositorio.
