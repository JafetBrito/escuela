// Genera supabase/migration_088.sql: el curso "Security+ desde cero" en public.courses.
// Uso: node scripts/build_security_plus_course.mjs
// Para añadir una clase publicada: agrégala a CLASES (número, videoId, etc.), corre el
// script y ejecuta la migración otra vez (es idempotente).
// El texto completo de cada video (para leer la clase sin audio) está en
// security_plus_textos.json: [quién habla, lo que dice], copiado de la narración;
// `inicios` marca en qué línea empieza cada capítulo.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const COURSE_ID = 'course-security-plus'
const TEXTOS = JSON.parse(readFileSync('scripts/security_plus_textos.json', 'utf8'))

// Temario del curso (plan aprobado; datos del examen comprobados el 27-11-2026).
const TEMARIO = [
  ['1', 'La tríada CIA y el modelo AAA', '1'],
  ['Especial', 'Operación Quetzal (Blue Team vs Red Team)', '1'],
  ['2', 'Controles de seguridad y gestión de cambios', '1'],
  ['3', 'Criptografía y certificados (PKI)', '1'],
  ['4', 'Quién ataca y por dónde entra', '2'],
  ['5', 'Malware e ingeniería social', '2'],
  ['6', 'Vulnerabilidades: aplicaciones, nube e IA', '2'],
  ['7', 'Mitigaciones y hardening', '2'],
  ['8', 'Nube, redes y Zero Trust', '3'],
  ['9', 'Protección de datos y resiliencia', '3'],
  ['10', 'Identidades y accesos (MFA)', '4'],
  ['11', 'Monitoreo, registros y SIEM', '4'],
  ['12', 'Gestión de vulnerabilidades', '4'],
  ['13', 'Respuesta a incidentes', '4'],
  ['14', 'Riesgo, normas y cumplimiento', '5'],
  ['15', 'Estrategia para el examen y simulacros', '—'],
]

const CLASES = [
  {
    num: '1',
    refuerzo: `<h2>Lo esencial</h2>
<ul>
<li><strong>Tríada CIA:</strong> confidencialidad (solo lo ve quien debe), integridad (no cambia sin permiso y, si cambia, lo sabes) y disponibilidad (funciona cuando se necesita).</li>
<li><strong>Su reverso, DAD:</strong> divulgación, alteración y destrucción.</li>
<li><strong>No repudio:</strong> nadie puede negar lo que hizo. Una cuenta compartida no lo da.</li>
<li><strong>AAA:</strong> autenticación (demuestra quién eres), autorización (qué puedes hacer) y registro (qué hiciste).</li>
</ul>
<h2>Casos para recordar</h2>
<ul>
<li>Equifax: copiaron datos, se rompió la confidencialidad.</li>
<li>SolarWinds y Stuxnet: alteraron, se rompió la integridad.</li>
<li>WannaCry y CrowdStrike: dejó de funcionar, se rompió la disponibilidad.</li>
</ul>
<h2>Trampas del examen</h2>
<ul>
<li>Contraseña más PIN no es autenticación multifactor: es el mismo factor dos veces.</li>
<li>Un hash no es cifrado: no se puede revertir.</li>
<li>La disponibilidad también se pierde por errores y fallas, no solo por ataques.</li>
</ul>`,
    inicios: [0, 5, 10, 15, 26, 40, 51, 58, 79, 93],
    videoId: 'IqjVRPuJ70s',
    titulo: 'La tríada CIA con 3 desastres reales',
    resumen: 'Tres desastres reales, y cada uno rompió un pilar distinto de la seguridad. La base de todo el examen: confidencialidad, integridad y disponibilidad, el no repudio y el modelo AAA.',
    capitulos: ['0:00 Tres desastres reales', '0:59 Qué vas a aprender', '1:51 La tríada CIA y su reverso (DAD)', '2:57 Confidencialidad: Equifax, estados de los datos y clasificación', '5:39 Integridad: Stuxnet, SolarWinds y los hashes', '8:57 Disponibilidad: WannaCry, CrowdStrike y la regla 3-2-1', '11:17 El equilibrio y el no repudio', '12:52 El modelo AAA: MFA, contraseñas y mínimo privilegio', '17:50 Cómo pensar las preguntas del examen + 6 preguntas', '20:37 Resumen y siguiente clase'],
    quiz: {
      question: 'Un analista quiere comprobar que el instalador que descargó no fue modificado. ¿Qué usa?',
      options: ['Cifrado simétrico', 'Un hash', 'Un balanceador de carga', 'Enmascaramiento de datos'],
      correctIndex: 1,
    },
  },
  {
    num: '2',
    refuerzo: `<h2>Lo esencial</h2>
<ul>
<li><strong>Cuatro categorías (quién lo aplica):</strong> técnico, de gestión, operativo y físico.</li>
<li><strong>Seis tipos (qué hace):</strong> directivo, disuasivo, preventivo, detectivo, correctivo y compensatorio.</li>
<li><strong>Defensa en profundidad:</strong> varias capas, por si una falla.</li>
<li><strong>Gestión de cambios:</strong> dueño, avisos, análisis de impacto, pruebas, plan para regresar, aprobación y horario. Al final, actualizar los documentos.</li>
</ul>
<h2>Casos para recordar</h2>
<ul>
<li>Knight Capital: actualizaron 7 de 8 servidores y nadie revisó.</li>
<li>Facebook 2021: un cambio de rutina desconectó sus centros de datos.</li>
<li>GitLab: borraron el servidor equivocado y la copia diaria no existía.</li>
<li>CrowdStrike: la actualización llegó a todos a la vez.</li>
</ul>
<h2>Trampas del examen</h2>
<ul>
<li>Disuadir no es impedir. Detectar no es detener.</li>
<li>La política es un control de gestión, aunque hable de tecnología.</li>
<li>Sin plan para regresar, no hay cambio.</li>
</ul>`,
    inicios: [0, 4, 7, 12, 23, 28, 33, 40, 46, 59, 62, 69, 73, 76, 90],
    videoId: 'LzNzaDxicmQ',
    titulo: 'Controles de seguridad y gestión de cambios',
    resumen: '460 millones de dólares perdidos en 45 minutos y ningún atacante. Cómo clasificar controles (cuatro categorías y seis tipos) y cómo hacer un cambio sin romper nada.',
    capitulos: ['0:00 45 minutos, 460 millones', '0:33 Qué vas a aprender', '1:17 Qué es un control', '1:58 Las cuatro categorías', '3:39 Los seis tipos de control', '4:36 El compensatorio: el que más se falla', '5:33 A jugar: categoría y tipo', '6:33 El día que Facebook desapareció', '7:29 La gestión de cambios, paso a paso', '9:38 Qué le faltó a Knight Capital', '10:07 Consecuencias técnicas, listas y documentos', '11:26 GitLab: borró el servidor equivocado', '12:19 CrowdStrike y los canarios', '12:55 Seis preguntas tipo examen', '15:42 Resumen y siguiente clase'],
    quiz: {
      question: 'Una fábrica no puede actualizar una máquina vieja, así que la aísla en su propia red. ¿Qué tipo de control es?',
      options: ['Detectivo', 'Compensatorio', 'Directivo', 'Disuasivo'],
      correctIndex: 1,
    },
  },
  {
    num: '3',
    refuerzo: `<h2>Lo esencial</h2>
<ul>
<li><strong>Cifrado simétrico:</strong> una sola llave, rápido (AES).</li>
<li><strong>Cifrado asimétrico:</strong> llave pública y privada, lento (RSA, curvas elípticas).</li>
<li><strong>Hash:</strong> huella que no se revierte. Las contraseñas se guardan con sal.</li>
<li><strong>Firma digital:</strong> integridad, origen y no repudio. No esconde nada.</li>
<li><strong>Certificado:</strong> una llave pública con alguien (la autoridad certificadora) que responde por ella.</li>
</ul>
<h2>Casos para recordar</h2>
<ul>
<li>DigiNotar: certificados falsos; se rompió la confianza, no el cifrado.</li>
<li>Adobe 2013: contraseñas cifradas con la misma llave y sin sal.</li>
<li>O2 y Ericsson: un certificado vencido dejó sin internet a millones.</li>
</ul>
<h2>Trampas del examen</h2>
<ul>
<li>Para cifrar, la llave pública del otro. Para firmar, tu llave privada.</li>
<li>La llave privada nunca va en la solicitud de certificado (CSR).</li>
<li>Si piden saber en tiempo real si está revocado, es OCSP.</li>
<li>MD5 y SHA-1 no son la respuesta correcta.</li>
</ul>`,
    inicios: [0, 4, 7, 10, 17, 25, 32, 34, 39, 47, 51, 57, 62, 65, 74, 89],
    videoId: 'Yg0KqpVoH7Q',
    titulo: 'Criptografía y certificados (PKI)',
    resumen: 'El candado de tu navegador no significa lo que crees. Cifrado simétrico y asimétrico, hash, sal, firma digital y certificados, casi sin matemáticas.',
    capitulos: ['0:00 El candado que mentía', '0:41 Qué vas a aprender', '1:11 Cifrado, huella y firma', '1:43 Una sola llave: AES y DES', '3:12 Dos llaves: pública y privada', '4:23 La huella: gato y gata', '5:45 La sal de las contraseñas', '6:11 La firma digital', '6:56 Certificados y autoridades', '8:18 Tipos de certificado', '9:02 Cuando un certificado se vence', '10:09 Qué falló con DigiNotar', '10:55 Qué significa el candado', '11:25 Qué tanto cifrar y dónde guardar las llaves', '13:04 Seis preguntas tipo examen', '16:02 Resumen y siguiente clase'],
    quiz: {
      question: 'Ana le manda un archivo secreto a Luis. ¿Con qué llave lo cifra?',
      options: ['La pública de Ana', 'La privada de Ana', 'La pública de Luis', 'La privada de Luis'],
      correctIndex: 2,
    },
  },
  {
    num: '4',
    refuerzo: `<h2>Lo esencial</h2>
<ul>
<li><strong>Tres preguntas para cualquier atacante:</strong> ¿es interno o externo?, ¿qué recursos tiene? y ¿qué tan sofisticado es?</li>
<li><strong>Actores y motivos:</strong> sin experiencia (<em>unskilled attacker</em>: curiosidad o presumir), crimen organizado (dinero y extorsión), un país (<em>state-sponsored</em>: espionaje, con ataques largos y callados o APT), <em>hacktivist</em> (ideología), terrorista (miedo y caos), la competencia (propiedad intelectual), el de adentro (<em>insider</em>: venganza o dinero) y el accidental (sin motivo).</li>
<li><strong>Hacker ético:</strong> entra con permiso, para encontrar las fallas antes.</li>
<li><strong>Vector (<em>threat vector</em>):</strong> el camino por donde entran: mensajes, códigos QR, archivos adjuntos con macros, el navegador y la sesión abierta, conexiones remotas, equipos sin actualizar, proveedores (<em>supply chain</em>), memorias USB, personas (<em>impersonation</em>), sitios envenenados (<em>watering hole</em>), IoT y OT, señales inalámbricas y la puerta física.</li>
</ul>
<h2>Casos para recordar</h2>
<ul>
<li>Colonial Pipeline 2021: una contraseña de una cuenta sin uso, sin segundo factor.</li>
<li>Target 2013: entraron por el proveedor del aire acondicionado.</li>
<li>Tesla 2020: ofrecieron dinero a un empleado, y él avisó.</li>
<li>MGM 2023: todo empezó, según se contó, con una llamada a la mesa de ayuda.</li>
</ul>
<h2>Trampas del examen</h2>
<ul>
<li>APT es alguien, no un virus.</li>
<li>El vector es el camino, no el daño ni el atacante.</li>
<li>Si solo usaron programas del propio sistema, es <em>living off the land</em>.</li>
<li>Si te roban la sesión (<em>session token</em>), no necesitan tu contraseña ni tu segundo paso.</li>
</ul>`,
    inicios: [0, 4, 7, 9, 13, 19, 23, 27, 35, 37, 43, 45, 49, 51, 53, 55, 57, 59, 63, 67, 80],
    videoId: 'mbgtBwIRnp8',
    titulo: 'Quién ataca y por dónde entra',
    resumen: 'Una contraseña olvidada vació las gasolineras. Los ocho sospechosos del examen, sus motivos y las once puertas por donde entran.',
    capitulos: ['0:00 La contraseña que nadie usaba', '0:34 Qué vas a aprender', '1:08 Tres preguntas para cualquier atacante', '1:28 Novatos y crimen organizado', '2:17 Países, causas y terroristas', '3:09 La competencia y el de adentro', '3:46 El que no quería hacer daño', '4:20 Tres expedientes: ¿quién fue?', '5:39 El camino: qué es un vector', '5:57 Correos, códigos QR y archivos', '7:03 El navegador y tu sesión', '7:22 Trabajar desde lejos y aparatos', '8:03 Atacar con tus propios programas', '8:21 La puerta del proveedor', '8:43 La memoria del estacionamiento', '9:02 Una llamada de diez minutos', '9:24 El abrevadero', '9:41 Cámaras, fábricas y la puerta de verdad', '10:16 Resolvemos el caso', '10:52 Cinco preguntas tipo examen', '13:23 Resumen y siguiente clase'],
    quiz: {
      question: 'Durante meses alguien copia en silencio los correos de un ministerio, sin borrar ni pedir nada. ¿Quién es lo más probable?',
      options: ['Un atacante sin experiencia', 'Crimen organizado', 'Un actor patrocinado por un país', 'Un hacktivista'],
      correctIndex: 2,
    },
  },
  {
    num: '5',
    refuerzo: `<h2>Lo esencial: los programas malignos</h2>
<ul>
<li><strong>Virus:</strong> se pega a un archivo y necesita que alguien lo abra. <strong>Gusano (<em>worm</em>):</strong> se mueve solo por la red.</li>
<li><strong>Troyano:</strong> parece algo que quieres. <strong>Ransomware:</strong> cifra y cobra rescate.</li>
<li><strong>Spyware</strong> espía, <strong>keylogger</strong> anota las teclas, <strong>adware</strong> mete anuncios.</li>
<li><strong>Rootkit:</strong> se esconde tan abajo que el sistema no lo ve.</li>
<li><strong>Bomba lógica:</strong> espera una fecha o un evento. <strong>Sin archivo (<em>fileless</em>):</strong> vive en la memoria y usa tus programas.</li>
</ul>
<h2>Los engaños</h2>
<ul>
<li><strong>Cuatro palancas:</strong> prisa, autoridad, miedo y curiosidad.</li>
<li><strong>Ocho máscaras:</strong> <em>phishing</em> (para todos), <em>spear phishing</em> (a tu medida), <em>whaling</em> (contra el jefe), <em>smishing</em> (mensaje), <em>vishing</em> (voz), <em>quishing</em> (código QR), <em>impersonation</em> (hacerse pasar por alguien) y <em>deepfake</em> (voz o cara hechas con IA).</li>
</ul>
<h2>Las huellas (IoC)</h2>
<ul>
<li><strong>Archivo:</strong> hash, artefactos, fechas (<em>timestamp</em>) y texto legible dentro del programa.</li>
<li><strong>Red:</strong> direcciones IP y dominios raros.</li>
<li><strong>Máquina:</strong> procesos malignos, consumo excesivo y registros manipulados.</li>
<li><strong>Cuenta:</strong> bloqueos, sesiones simultáneas y viaje imposible.</li>
</ul>
<h2>Trampas del examen</h2>
<ul>
<li>Si alguien tuvo que abrirlo, piensa en virus; si se movió solo, es gusano.</li>
<li>En <em>whaling</em>, el jefe es la víctima.</li>
<li>Smishing es mensaje; vishing es voz.</li>
<li>Si el antivirus revisa todo el disco y no encuentra nada, piensa en <em>fileless</em>.</li>
</ul>`,
    inicios: [0, 5, 8, 10, 15, 17, 19, 21, 25, 28, 30, 37, 39, 43, 53, 55, 57, 62, 73, 87, 89, 90],
    videoId: 'SevsUwDHD6w',
    titulo: 'Malware e ingeniería social',
    resumen: 'Un correo de amor infectó millones de computadoras. Diez programas malignos, ocho engaños y las doce huellas para descubrirlos.',
    capitulos: ['0:00 La carta que decía «te amo»', '0:32 Qué vas a aprender', '1:05 Tres preguntas para cada frasco', '1:17 Virus y gusano', '2:03 Troyano', '2:27 Secuestrador', '2:56 El espía y el que anota tus teclas', '3:22 Anuncios y el que se esconde', '3:57 La bomba lógica', '4:31 El que no tiene archivo', '4:46 Tres frascos sin etiqueta', '5:52 ¿Qué era la carta?', '6:13 Las cuatro palancas del engaño', '6:43 Las ocho máscaras', '8:03 Por qué el teléfono funciona mejor', '8:27 Hacerse pasar por otro', '8:48 La voz clonada y la pregunta del libro', '9:24 Las doce huellas', '11:06 Cinco preguntas tipo examen', '13:37 Resumen', '14:07 La pregunta de tu familia', '14:21 Quién escribió la carta'],
    quiz: {
      question: 'Un director recibe un correo hecho a su medida, con un enlace para "firmar un contrato urgente". ¿Qué es?',
      options: ['Smishing', 'Whaling', 'Vishing', 'Quishing'],
      correctIndex: 1,
    },
  },
]

// Recursos por clase: [nombre, enlace, seAbreAparte]. seAbreAparte = el sitio no deja
// mostrarse dentro de la app (X-Frame-Options / CSP, comprobado el 26-12-2026).
const RECURSOS = {
  intro: [
    ['Página oficial del examen (CompTIA)', 'https://www.comptia.org/certifications/security', true],
    ['Todas las clases en YouTube', 'https://www.youtube.com/playlist?list=PLQsaGX7i23_s', true],
    ['Para practicar: TryHackMe', 'https://tryhackme.com/', true],
  ],
  1: [
    ['Calcula un hash SHA-256 y compruébalo tú', 'https://emn178.github.io/online-tools/sha256.html'],
    ['Activa el segundo factor: guía de CISA (en inglés)', 'https://www.cisa.gov/MFA', true],
    ['Glosario de seguridad de NIST (en inglés)', 'https://csrc.nist.gov/glossary', true],
  ],
  2: [
    ['La caída de Facebook de 2021, contada por ellos (en inglés)', 'https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/'],
    ['El borrado de GitLab, contado por ellos (en inglés)', 'https://about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31/', true],
    ['Controles CIS (en inglés)', 'https://www.cisecurity.org/controls', true],
    ['Catálogo de controles NIST SP 800-53 (en inglés)', 'https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final', true],
  ],
  3: [
    ['CyberChef: cifra, descifra y calcula hashes', 'https://gchq.github.io/CyberChef/'],
    ['Cómo funciona un certificado: Let’s Encrypt', 'https://letsencrypt.org/es/how-it-works/', true],
  ],
  4: [
    ['MITRE ATT&CK: cómo entran los atacantes (en inglés)', 'https://attack.mitre.org/tactics/TA0001/'],
    ['Aviso de CISA sobre DarkSide y Colonial Pipeline (en inglés)', 'https://www.cisa.gov/news-events/cybersecurity-advisories/aa21-131a', true],
    ['Fallas que ya se están aprovechando, según CISA (en inglés)', 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog', true],
    ['Informe de Verizon sobre filtraciones (en inglés)', 'https://www.verizon.com/business/resources/reports/dbir/', true],
    ['¿Tu correo salió en una filtración? Have I Been Pwned', 'https://haveibeenpwned.com/', true],
  ],
  5: [
    ['Prueba: ¿reconoces un correo falso? (Google)', 'https://phishingquiz.withgoogle.com/'],
    ['No More Ransom: ayuda contra el ransomware', 'https://www.nomoreransom.org/es/index.html'],
    ['VirusTotal: revisa un enlace (no subas archivos privados)', 'https://www.virustotal.com/gui/home/upload', true],
    ['MITRE ATT&CK: programas malignos (en inglés)', 'https://attack.mitre.org/software/'],
  ],
}
const recursos = (clave) => RECURSOS[clave].map(([label, url, aparte]) => ({ label, url, ...(aparte && { newTab: true }) }))

const tabla = (cabecera, filas) => `<div class="overflow-x-auto"><table><thead><tr>${cabecera.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`

const publicadas = new Set(CLASES.map((c) => c.num))

const intro = {
  type: 'text',
  title: 'Antes de empezar: el examen y el temario',
  resources: recursos('intro'),
  description: 'Qué es CompTIA Security+, cómo es el examen y todas las clases del curso.',
  content: `
<div class="tip">🔐 Curso independiente de <strong>Oliver Academy</strong> para preparar el examen <strong>CompTIA Security+ SY0-801 (V8)</strong>. No es un curso oficial de CompTIA.</div>
<h2>El examen</h2>
<ul>
<li>Hasta 90 preguntas: opción múltiple y simulaciones (PBQ).</li>
<li>90 minutos.</li>
<li>Se aprueba con 750 en una escala de 100 a 900 (no es un porcentaje de aciertos).</li>
<li>La certificación vale 3 años.</li>
</ul>
<div class="warn">Datos comprobados el 27 de noviembre de 2026. Antes de inscribirte, revisa precio, idiomas y fechas en la <a href="https://www.comptia.org/certifications/security" target="_blank" rel="noreferrer">página oficial de CompTIA</a>.</div>
<h2>Los cinco dominios</h2>
${tabla(['Dominio', 'Peso'], [['1. Conceptos generales de seguridad', '16 %'], ['2. Amenazas, vulnerabilidades y ataques', '24 %'], ['3. Arquitectura de seguridad', '19 %'], ['4. Operaciones de seguridad', '27 %'], ['5. Gestión y supervisión del programa de seguridad', '14 %']])}
<h2>Temario del curso</h2>
${tabla(['Clase', 'Tema', 'Dominio', 'Estado'], TEMARIO.map(([n, t, d]) => [n, t, d, publicadas.has(n) ? '<strong>Disponible</strong>' : 'Próximamente']))}
`,
}

// Cada capítulo como título y, debajo, todo lo que se dice; el nombre aparece al cambiar quién habla.
const textoCompleto = (c) => c.capitulos.map((capitulo, i) => {
  const [tiempo, ...titulo] = capitulo.split(' ')
  let habla = ''
  const parrafos = TEXTOS[c.num].slice(c.inicios[i], c.inicios[i + 1]).map(([quien, texto]) => {
    const nombre = quien === habla ? '' : `<strong>${quien}:</strong> `
    habla = quien
    return `<p>${nombre}${texto}</p>`
  })
  return `<h2>${titulo.join(' ')} · ${tiempo}</h2>\n${parrafos.join('\n')}`
}).join('\n')

const videos = CLASES.map((c) => ({
  type: 'video',
  title: `Clase ${c.num}: ${c.titulo}`,
  description: c.resumen,
  videoId: c.videoId,
  horizontalOnly: true,
  content: `<p>${c.resumen}</p>\n${c.refuerzo}`,
  transcript: `<div class="tip">📝 Todo lo que se dice en el video, para leerlo sin audio.</div>\n${textoCompleto(c)}`,
  quiz: c.quiz,
  resources: recursos(c.num),
}))

const modules = [intro, ...videos].map((m, i) => ({ id: i, order: i, exercises: [], resources: [], ...m }))

for (const c of CLASES) {
  assert.match(c.videoId, /^[\w-]{11}$/)
  assert.equal(c.inicios.length, c.capitulos.length, `capítulos e inicios no cuadran en la clase ${c.num}`)
  assert.ok(c.inicios.every((n, i) => (i ? n > c.inicios[i - 1] : n === 0) && n < TEXTOS[c.num].length), `inicios mal puestos en la clase ${c.num}`)
  assert.ok(c.quiz.options[c.quiz.correctIndex], `respuesta fuera de rango en la clase ${c.num}`)
  assert.ok(RECURSOS[c.num]?.length, `faltan recursos en la clase ${c.num}`)
  assert.ok(TEMARIO.some(([n]) => n === c.num), `la clase ${c.num} no está en el temario`)
}

const sql = (v) => (typeof v === 'string' ? `'${v.replace(/'/g, "''")}'` : `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`)

const course = {
  id: COURSE_ID,
  title: 'Security+ desde cero (CompTIA SY0-801)',
  description: `Prepárate para la certificación CompTIA Security+ con casos reales. ${CLASES.length} clases en video disponibles de 15; se van agregando las demás.`,
  ai_instructions: 'Eres Oliver, el gato naranja y profesor de la Academia de Ciberseguridad de Oliver Academy, guiando el curso "Security+ desde cero". Explica los conceptos del examen SY0-801 con ejemplos de la vida diaria, ayuda a razonar las preguntas tipo examen y recalca el uso ético y legal. No inventes datos del examen: manda a la página oficial de CompTIA.',
  icon: '🔐',
  color: '#10b981',
  category: 'Ciberseguridad',
  subcategory: 'Certificaciones',
  difficulty: 'principiante',
}

writeFileSync('supabase/migration_088.sql', `-- Migración 088 — curso "Security+ desde cero" (${modules.length} lecciones).
-- Generado por scripts/build_security_plus_course.mjs. Idempotente.
insert into public.courses
  (id, title, description, ai_instructions, icon, color, category, subcategory, difficulty, locked, modules)
values (
  ${[course.id, course.title, course.description, course.ai_instructions, course.icon, course.color, course.category, course.subcategory, course.difficulty].map(sql).join(', ')},
  false,
  ${sql(modules)}
)
on conflict (id) do update set
  title = excluded.title, description = excluded.description, ai_instructions = excluded.ai_instructions,
  icon = excluded.icon, color = excluded.color, category = excluded.category,
  subcategory = excluded.subcategory, difficulty = excluded.difficulty, locked = excluded.locked,
  modules = excluded.modules, updated_at = now();

select id, title, jsonb_array_length(modules) as lecciones from public.courses where id = '${COURSE_ID}';
`)
console.log('ok', modules.length, 'lecciones')
