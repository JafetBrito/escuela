# Cómo contribuir

¡Gracias por querer ayudar! Aquí cabe de todo: código, cursos, traducciones, correcciones
de contenido, ideas y reportes de errores.

## Antes de empezar

1. Abre un *issue* contando qué quieres hacer, sobre todo si es grande.
2. Haz un *fork* y crea una rama: `git checkout -b mi-cambio`.
3. `npm install` y `npm run dev` (ver el README).

## Reglas del código

- `npm run lint` debe pasar en los archivos que toques, y `npm run build` debe compilar.
- Todo texto visible va por el sistema de idiomas (`src/i18n`); no dejes textos fijos.
- No subas claves, tokens ni datos personales. La `anon key` de Supabase es pública por
  diseño: la seguridad real está en las políticas RLS, así que **toda tabla nueva lleva RLS**.
- Cambios en la base de datos = un archivo SQL nuevo en `supabase/`, nunca editar uno viejo.

## Contenido y recursos

- Solo sube contenido propio o con licencia que permita redistribuirlo (CC0, CC-BY, MIT...).
- Si usas un recurso de terceros, agrega su licencia o crédito junto a él.
- Imágenes, modelos y libros sin origen claro no se aceptan.

## Licencia de tu aporte

Al enviar un *pull request* aceptas que tu aporte se publique bajo **AGPL-3.0**, igual que
el resto del proyecto. Los cursos de la comunidad pueden usar otra licencia abierta si lo
indicas en el propio curso.

## Conducta

Trato respetuoso y paciente. Esto es una escuela: se pregunta sin miedo y se corrige con
amabilidad.
