-- Migración 089 — texto del audio de los videos (18 clases).
-- Generado por scripts/build_video_textos.mjs. Idempotente.
with textos(curso, modulo, audio, refuerzo) as (values
('course-ciberseguridad-basica', '0', '<p>Bienvenida a Ciberseguridad para Todos, un curso presentado por Rúbics Digital Solutions, con el lema: crear un mundo digital más seguro.</p>
<p>A lo largo de este curso vas a seguir a dos compañeros de trabajo: Emma y Raúl.</p>
<p>Emma aplica, una por una, cada técnica que vas a aprender aquí. Nunca reutiliza una contraseña, activa la verificación en dos pasos en cada cuenta importante, y desconfía de cualquier mensaje que le pida actuar con urgencia.</p>
<p>Raúl piensa distinto. Usa la misma contraseña en casi todas sus cuentas desde hace años, y cada vez que una aplicación le pide activar la verificación en dos pasos, la pospone para después.</p>
<p>Vas a ver a dónde lleva cada camino. Incluyendo el día exacto en que, sin que Raúl se diera cuenta, alguien abrió un crédito a su nombre.</p>
<p>Esta historia es ficticia, creada solo para este curso. Pero cada técnica que usa el atacante es completamente real, y pasa todos los días.</p>
<p>Vas a aprender a crear contraseñas realmente seguras, y a usar un gestor de contraseñas gratuito para no tener que memorizarlas nunca más.</p>
<p>Vas a aprender a reconocer phishing, ingeniería social y malware, además de herramientas gratuitas reales: un antivirus, una VPN, y cómo revisar si tu correo ya fue filtrado alguna vez.</p>
<p>No necesitas experiencia técnica para este curso. Solo necesitas estar dispuesto a hacer, esta semana, lo que Raúl siguió posponiendo.</p>', '<p>Este curso sigue a dos compañeros de trabajo: Emma, que aplica cada técnica de seguridad, y Raúl, que la va posponiendo.</p><ul><li>Contraseñas seguras y un gestor de contraseñas gratuito.</li><li>Verificación en dos pasos.</li><li>Cómo reconocer phishing, ingeniería social y malware.</li><li>Herramientas gratuitas: antivirus, VPN y revisar si tu correo se filtró.</li></ul><p>No necesitas experiencia técnica.</p>'),
('course-ciberseguridad-basica', '1', '<p>Por qué importa la ciberseguridad. La mayoría de los ataques no buscan a alguien importante, te buscan a ti, junto con un millón de personas más.</p>
<p>Es barato para un atacante mandar un millón de correos falsos. Si solo uno de cada mil cae, ya le valió la pena.</p>
<p>No necesitas ser un objetivo especial. Basta con estar descuidado en el momento equivocado.</p>
<p>En este curso vas a aprender exactamente qué hacer, con herramientas gratuitas reales, siguiendo la historia de Emma y Raúl.</p>', ''),
('course-ciberseguridad-basica', '2', '<p>Contraseñas seguras: tu primera línea de defensa.</p>
<p>Raúl usa la misma contraseña en todo. Si una sola cuenta se filtra, un atacante la prueba automáticamente en todas las demás, se llama credential stuffing.</p>
<p>Una contraseña fuerte no es un montón de símbolos raros, es una frase larga y aleatoria. Entre más larga, exponencialmente más difícil de adivinar.</p>
<p>La regla de oro: nunca repitas contraseñas. Sobre todo la de tu correo, con acceso a él se puede resetear casi cualquier otra cuenta tuya.</p>', ''),
('course-ciberseguridad-basica', '3', '<p>Cómo tener una contraseña distinta y fuerte en cada cuenta, sin volverte loco memorizándolas. Con un gestor de contraseñas.</p>
<p>Bitwarden es gratuito, de código abierto, y funciona en tu computadora, tu celular y tu navegador.</p>
<p>Solo memorizas una contraseña maestra. Bitwarden genera y recuerda el resto por ti, largas, aleatorias, imposibles de adivinar.</p>
<p>Empieza por tu correo, tu banco y tus redes sociales. El resto lo vas agregando poco a poco.</p>', ''),
('course-ciberseguridad-basica', '4', '<p>La autenticación de dos factores, o 2FA, es el candado extra de tus cuentas.</p>
<p>Aunque un atacante tenga tu contraseña, sin el código de tu celular no puede entrar.</p>
<p>Una aplicación de autenticación, como Google Authenticator, es más segura que recibir el código por mensaje de texto.</p>
<p>Actívalo primero en tu correo, es la cuenta que un atacante usaría para resetear todas las demás.</p>', ''),
('course-ciberseguridad-basica', '5', '<p>Phishing: cuando alguien se hace pasar por tu banco, o por una empresa de confianza, para robarte información.</p>
<p>Las señales: urgencia extrema, un saludo genérico como estimado cliente, y un remitente con un dominio raro.</p>
<p>Ningún banco real te pide tu contraseña completa por correo. Nunca.</p>
<p>Truco seguro: nunca uses el enlace del correo. Abre tu navegador aparte, y escribe tú mismo la dirección oficial.</p>', ''),
('course-ciberseguridad-basica', '6', '<p>Ingeniería social: manipular a una persona, no a una computadora.</p>
<p>Vishing es la llamada falsa. Smishing es el mensaje de texto falso. Mismo engaño, canal distinto.</p>
<p>Casi todos estos ataques usan las mismas tres palancas: urgencia, autoridad, y miedo.</p>
<p>Cuando sientas las tres juntas en un mensaje inesperado, detente, y verifica por otro canal antes de actuar.</p>', ''),
('course-ciberseguridad-basica', '7', '<p>Malware es cualquier programa diseñado para dañarte o espiarte. El más peligroso: el ransomware.</p>
<p>El ransomware cifra todos tus archivos, y pide un pago para liberarlos. Pagar no garantiza nada.</p>
<p>Entra por adjuntos de correo, software pirata, y memorias USB desconocidas.</p>
<p>Tu mejor defensa real: un antivirus activo, y copias de seguridad recientes. Si te cifran los archivos, simplemente restauras, sin pagarle nada al atacante.</p>', ''),
('course-ciberseguridad-basica', '8', '<p>Herramienta real: tu antivirus, y cómo reforzarlo, gratis.</p>
<p>Si usas Windows, ya tienes Microsoft Defender integrado y activo, un antivirus real, sin costo.</p>
<p>Refuerzo gratuito: Malwarebytes, para un escaneo completo cada mes.</p>
<p>Nunca instales dos antivirus a la vez, se interfieren entre sí, y te dejan menos protegido, no más.</p>', ''),
('course-ciberseguridad-basica', '9', '<p>Wi-Fi pública y VPN: cuidado con las redes que no controlas.</p>
<p>En una red Wi-Fi pública, no sabes quién más está conectado, ni si el punto de acceso es siquiera legítimo.</p>
<p>Una VPN cifra todo tu tráfico. Incluso en una red comprometida, nadie más puede ver lo que haces.</p>
<p>ProtonVPN tiene un plan gratuito real. Úsalo siempre que estés en un café, aeropuerto, o cualquier red que no sea tuya.</p>', ''),
('course-ciberseguridad-basica', '10', '<p>Actualizaciones de software: la defensa que ignoras sin darte cuenta.</p>
<p>Cuando una empresa corrige una falla de seguridad, también le está avisando a los atacantes exactamente dónde estaba.</p>
<p>Quien no actualiza, sigue expuesto a un problema que ya es público.</p>
<p>Activa las actualizaciones automáticas en tu sistema, tu navegador, y tu celular. Es la defensa más simple que existe.</p>', ''),
('course-ciberseguridad-basica', '11', '<p>Copias de seguridad: la regla 3-2-1.</p>
<p>Tres copias de tus archivos. Dos tipos de almacenamiento distintos. Una copia fuera de tu casa.</p>
<p>Google Drive y OneDrive dan varios gigas gratis. Sube ahí tus fotos y documentos importantes.</p>
<p>Si un ransomware cifra tus archivos algún día, simplemente restauras tu copia. Sin pagarle nada a nadie.</p>', ''),
('course-ciberseguridad-basica', '12', '<p>Privacidad en redes sociales: lo que publicas es munición.</p>
<p>Tu fecha de nacimiento, el nombre de tu mascota, dónde trabajas, todo eso ayuda a un atacante a construir un ataque más creíble.</p>
<p>Pon tu perfil en privado, y limita quién ve tu lista de amigos.</p>
<p>No se trata de dejar las redes sociales. Se trata de decidir a propósito qué compartes.</p>', ''),
('course-ciberseguridad-basica', '13', '<p>Navegación segura: hábitos simples que evitan la mayoría de los problemas.</p>
<p>El candado, o HTTPS, confirma que tu conexión está cifrada, pero no que el sitio sea de fiar.</p>
<p>Descarga software solo de la fuente oficial, nunca de sitios de descarga gratis de terceros.</p>
<p>Antes de hacer clic en un enlace, pasa el mouse encima para ver la dirección real.</p>', ''),
('course-ciberseguridad-basica', '14', '<p>Seguridad en el trabajo: tu responsabilidad no termina en casa.</p>
<p>Nunca conectes una memoria USB desconocida a tu computadora del trabajo.</p>
<p>Bloquea tu pantalla cada vez que te alejes, aunque sea un momento.</p>
<p>Y reporta cualquier correo sospechoso a tu equipo de soporte. Así avisan a todos antes de que alguien más caiga.</p>', ''),
('course-ciberseguridad-basica', '15', '<p>El clímax: Raúl cae en la trampa.</p>
<p>Un lunes por la mañana, a Raúl le llega un correo de su banco. Asunto: actividad inusual detectada, verifica tu cuenta en las próximas veinticuatro horas o será suspendida.</p>
<p>El correo se ve profesional. Tiene el logo correcto, los colores correctos. Raúl, con prisa antes de una junta, hace clic en el enlace sin pensarlo dos veces.</p>
<p>La página que se abre es idéntica al sitio real de su banco, píxel por píxel. Raúl escribe ahí mismo su usuario y su contraseña.</p>
<p>Esa contraseña es la misma que usa en su correo, en sus redes sociales, y en el sistema del trabajo. Al escribirla ahí, sin darse cuenta, se la está entregando al atacante.</p>
<p>Sin verificación en dos pasos que lo detenga, el atacante entra directo a la cuenta bancaria de Raúl, cambia su información de contacto, y con esos mismos datos solicita un crédito a su nombre en otra institución.</p>
<p>Semanas después, Raúl recibe una llamada de cobranza, por una deuda que él nunca pidió.</p>
<p>El mismo atacante intentó el mismo truco con Emma. Su contraseña era única, y estaba a salvo en su gestor de contraseñas. Y aunque la hubiera conseguido, la verificación en dos pasos de Emma lo habría detenido de inmediato.</p>
<p>Emma ni siquiera se enteró de que fue un objetivo. Su rutina de seguridad, simplemente, funcionó en silencio.</p>
<p>En la siguiente clase vas a ver, paso a paso, qué hacer si esto llega a pasarte a ti.</p>', '<p>Así cae Raúl, paso a paso:</p><ol><li>Un correo de «su banco» le mete prisa: verifica tu cuenta en 24 horas.</li><li>Hace clic y escribe su usuario y contraseña en una página copiada.</li><li>Esa contraseña es la misma en todo y no tiene verificación en dos pasos.</li><li>El atacante entra, cambia sus datos y pide un crédito a su nombre.</li></ol><p>A Emma la intentan engañar igual y no pasa nada: contraseña única, gestor y dos pasos.</p>'),
('course-ciberseguridad-basica', '16', '<p>Robo de identidad: qué hacer si ya te hackearon.</p>
<p>Cambia la contraseña de inmediato, desde un dispositivo limpio, y activa 2FA si no lo tenías.</p>
<p>Contacta a tu banco directamente, con el número oficial, nunca el que venga en un correo.</p>
<p>Have I Been Pwned te dice, gratis, si tu correo ya apareció en alguna filtración conocida.</p>', ''),
('course-ciberseguridad-basica', '17', '<p>Así se mantuvo protegida Emma. El mismo ataque, dos finales distintos.</p>
<p>Tu checklist de esta semana: gestor de contraseñas, 2FA, antivirus activo, y una copia de seguridad.</p>
<p>No necesitas hacerlo todo hoy. Solo necesitas empezar por uno, hoy, y seguir mañana.</p>
<p>Este curso fue posible gracias a Rúbics Digital Solutions. Crear un mundo digital más seguro.</p>', '')
)
update public.courses c set updated_at = now(), modules = (
  select jsonb_agg(
    case when t.audio is null then x.m
    else x.m || jsonb_build_object('transcript', t.audio)
      || case when t.refuerzo <> '' and coalesce(x.m->>'content', '') = '' then jsonb_build_object('content', t.refuerzo) else '{}'::jsonb end
    end order by x.n)
  from jsonb_array_elements(c.modules) with ordinality as x(m, n)
  left join textos t on t.curso = c.id and t.modulo = x.m->>'id'
)
where c.id in ('course-ciberseguridad-basica');

select c.id, count(*) filter (where m ? 'transcript') as con_texto_del_audio, count(*) as lecciones
from public.courses c, jsonb_array_elements(c.modules) m where c.id in ('course-ciberseguridad-basica') group by c.id;
