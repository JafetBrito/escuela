import { useLocaleStore } from '../../i18n'

// Texto en línea para las páginas públicas: L(es, en, fr). El francés es opcional
// (si falta, se muestra en inglés). Igual que tr(), se calcula una vez: cambiar
// de idioma recarga la página.
export const L = (es, en, fr) => {
  const lang = useLocaleStore.getState().lang
  if (lang === 'en') return en
  if (lang === 'fr') return fr ?? en
  return es
}
