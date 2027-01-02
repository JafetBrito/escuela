import { L } from './L'
import { RepoButton } from './ui'
import { LINUX_INSTALL } from '../../config/project'

// Instalación del software en Debian y Kali. La usan la portada y /descargar.
export default function LinuxInstall({ className = '' }) {
  return (
    <div className={`flex flex-col gap-4 rounded-3xl border border-[#34d399]/40 bg-surface p-6 text-left md:p-8 ${className}`}>
      <h2 className="text-2xl font-extrabold">🐧 {L('Instálalo en Debian o Kali', 'Install it on Debian or Kali', 'Installez-le sur Debian ou Kali')}</h2>
      <p className="text-sm text-text-muted">
        {L('Versión alpha para pruebas, equipos de 64 bits. Copia y pega en tu terminal:', 'Alpha build for testing, 64-bit computers. Paste into your terminal:', 'Version alpha de test, ordinateurs 64 bits. Collez dans votre terminal :')}
      </p>
      <pre className="overflow-x-auto rounded-xl bg-background p-4 text-xs leading-relaxed"><code>{LINUX_INSTALL}</code></pre>
      <div className="flex flex-col gap-3 sm:flex-row">
        <RepoButton path="/blob/main/desktop/LINUX.md">{L('Guía y repositorio en GitHub', 'Guide and repository on GitHub', 'Guide et dépôt sur GitHub')}</RepoButton>
        <RepoButton path="/releases">{L('Versiones publicadas', 'Releases', 'Versions publiées')}</RepoButton>
      </div>
    </div>
  )
}
