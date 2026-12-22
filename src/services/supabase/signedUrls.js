import { supabase } from './client'

// El bucket 'task-submissions' es privado (migration_087). En la BD y dentro
// de los .md siguen guardadas URLs "públicas" (las de antes y las que genera
// getPublicUrl al subir); aquí se les extrae la ruta y se firma una URL nueva.
const BUCKET = 'task-submissions'
const RE = new RegExp(`https?://[^\\s)"'<>]+/storage/v1/object/(?:public|sign)/${BUCKET}/([^\\s)"'<>?]+)`, 'g')
const TTL = 3600

const pathOf = (url) => {
  const m = new RegExp(RE.source).exec(url ?? '')
  return m ? decodeURIComponent(m[1]) : null
}

/** URL firmada para una entrega; si no es del bucket, devuelve la misma URL. */
export async function signSubmissionUrl(url) {
  const path = pathOf(url)
  if (!path) return url
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, TTL)
  return data?.signedUrl ?? url
}

/** Firma todas las imágenes/enlaces del bucket que aparezcan dentro de un markdown. */
export async function signSubmissionMarkdown(md) {
  const urls = [...new Set(md.match(RE) ?? [])]
  if (!urls.length) return md
  const paths = urls.map(pathOf)
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, TTL)
  let out = md
  urls.forEach((u, i) => { if (data?.[i]?.signedUrl) out = out.split(u).join(data[i].signedUrl) })
  return out
}
