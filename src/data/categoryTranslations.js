// Traducción al inglés de nombres de categoría/subcategoría/tema — un solo
// diccionario plano término-en-español → término-en-inglés, reutilizado en
// toda la sección de Academias sin importar de qué archivo viene el string
// (categoryMeta.js keys, categoryTaxonomy.js region titles/subcategory
// names/topics, y courses.json's campo `subcategory`). Son todos nombres de
// materia/tema — mismo tipo de dato, misma tabla.
export const CATEGORY_NAME_EN = {
  // categoryMeta.js keys
  'Inteligencia Artificial': 'Artificial Intelligence',
  Productividad: 'Productivity',
  Diseño: 'Design',
  Idiomas: 'Languages',
  Programación: 'Programming',
  Ciberseguridad: 'Cybersecurity',
  Guias: 'Guides',
  Filosofía: 'Philosophy',
  Pruebas: 'Trials',
  'Claude para Todos': 'Claude for Everyone',
  Estrategia: 'Strategy',
  Medicina: 'Medicine',
  Biología: 'Biology',
  'Ciencias Sociales': 'Social Sciences',
  Historia: 'History',
  Matemáticas: 'Mathematics',
  Ética: 'Ethics',
  Antropología: 'Anthropology',
  Neurociencia: 'Neuroscience',
  Economía: 'Economics',
  Derecho: 'Law',
  Astronomía: 'Astronomy',
  Física: 'Physics',
  Química: 'Chemistry',
  Literatura: 'Literature',
  Arte: 'Art',
  Sociología: 'Sociology',
  Ingeniería: 'Engineering',
  Lógica: 'Logic',
  'Alfabetización Digital': 'Digital Literacy',
  China: 'China',
  Otros: 'Other',

  // gamesRegistry.js category values not already covered above
  Simuladores: 'Simulators',
  Música: 'Music',
  Ciencias: 'Sciences',

  // TasksPage.jsx SUBJECTS keys not already covered above (task.subject is a
  // free-text DB value shared with these category/topic names for several
  // subjects — reusing this same dictionary avoids a second lookup table)
  Geografía: 'Geography',
  General: 'General',

  // utils/regions.js SPECIAL_REGIONS titles (Dashboard "world map" + Progress
  // region bars) — distinct from the plain category names above
  'Academia de IA': 'AI Academy',
  'Academia de Idiomas': 'Language Academy',

  // categoryTaxonomy.js region titles
  'Ciencias Formales': 'Formal Sciences',
  'Ciencias Naturales': 'Natural Sciences',
  'Humanidades y Artes': 'Humanities & Arts',
  'Ciencias Aplicadas': 'Applied Sciences',
  'Plataforma y Habilidades': 'Platform & Skills',

  // categoryTaxonomy.js subcategory names (not already covered above)
  'Ciencias de la Computación': 'Computer Science',
  'Ciencias de la Tierra y el Espacio': 'Earth & Space Sciences',
  Psicología: 'Psychology',
  'Economía y Negocios': 'Economics & Business',
  'Sociología y Antropología': 'Sociology & Anthropology',
  'Historia y Geografía': 'History & Geography',
  'Ciencias Políticas y Derecho': 'Political Science & Law',
  'Lenguas y Lingüística': 'Languages & Linguistics',
  'Artes Visuales': 'Visual Arts',
  'Artes Escénicas y Música': 'Performing Arts & Music',
  'Medicina y Ciencias de la Salud': 'Medicine & Health Sciences',
  Educación: 'Education',
  'Agricultura y Veterinaria': 'Agriculture & Veterinary Science',
  'Comunicación y Medios': 'Communication & Media',
  'Herramientas y hábitos': 'Tools & Habits',

  // topics — Ciencias Formales
  Álgebra: 'Algebra',
  Cálculo: 'Calculus',
  Geometría: 'Geometry',
  'Probabilidad y Estadística': 'Probability & Statistics',
  Topología: 'Topology',
  'Arquitectura de Sistemas': 'Systems Architecture',
  'Desarrollo de Software': 'Software Development',
  'Bases de Datos': 'Databases',
  'Modelos de Lenguaje': 'Language Models',
  'Prompt Engineering': 'Prompt Engineering',
  'Automatización con IA': 'AI Automation',
  'Ethical Hacking': 'Ethical Hacking',
  Criptografía: 'Cryptography',
  'Seguridad de Redes': 'Network Security',
  'Seguridad Ofensiva y Defensiva': 'Offensive & Defensive Security',
  'Lógica Clásica': 'Classical Logic',
  'Lógica Matemática': 'Mathematical Logic',
  'Lógica Computacional': 'Computational Logic',

  // topics — Ciencias Naturales
  'Mecánica Clásica': 'Classical Mechanics',
  'Física Cuántica': 'Quantum Physics',
  Termodinámica: 'Thermodynamics',
  Astrofísica: 'Astrophysics',
  Óptica: 'Optics',
  'Química Orgánica': 'Organic Chemistry',
  'Química Inorgánica': 'Inorganic Chemistry',
  'Físico-química': 'Physical Chemistry',
  Bioquímica: 'Biochemistry',
  Genética: 'Genetics',
  'Biología Celular': 'Cell Biology',
  Ecología: 'Ecology',
  Zoología: 'Zoology',
  Botánica: 'Botany',
  Microbiología: 'Microbiology',
  Geología: 'Geology',
  Meteorología: 'Meteorology',
  Oceanografía: 'Oceanography',

  // topics — Ciencias Sociales
  'Psicología Clínica': 'Clinical Psychology',
  'Psicología Cognitiva': 'Cognitive Psychology',
  'Psicología Social': 'Social Psychology',
  Neuropsicología: 'Neuropsychology',
  Microeconomía: 'Microeconomics',
  Macroeconomía: 'Macroeconomics',
  Finanzas: 'Finance',
  Administración: 'Management',
  Marketing: 'Marketing',
  'Sociología Urbana': 'Urban Sociology',
  Demografía: 'Demographics',
  'Antropología Cultural': 'Cultural Anthropology',
  Arqueología: 'Archaeology',
  'Historia Antigua': 'Ancient History',
  'Historia Contemporánea': 'Contemporary History',
  'Geografía Humana': 'Human Geography',
  'Geografía Política': 'Political Geography',
  'Relaciones Internacionales': 'International Relations',
  'Teoría Política': 'Political Theory',
  'Derecho Constitucional': 'Constitutional Law',
  'Derecho Internacional': 'International Law',

  // topics — Humanidades y Artes
  Epistemología: 'Epistemology',
  'Lógica Filosófica': 'Philosophical Logic',
  Estética: 'Aesthetics',
  'Adquisición de Idiomas': 'Language Acquisition',
  Fonética: 'Phonetics',
  Semántica: 'Semantics',
  Traducción: 'Translation',
  'Literatura Clásica': 'Classical Literature',
  Poesía: 'Poetry',
  Narrativa: 'Fiction',
  Ensayo: 'Essay',
  Dibujo: 'Drawing',
  Pintura: 'Painting',
  Escultura: 'Sculpture',
  'Arte Digital y Modelado 3D': 'Digital Art & 3D Modeling',
  Fotografía: 'Photography',
  Teatro: 'Theater',
  Cinematografía: 'Cinematography',
  'Teoría Musical': 'Music Theory',
  Composición: 'Composition',

  // topics — Ciencias Aplicadas
  Anatomía: 'Anatomy',
  Pediatría: 'Pediatrics',
  Cirugía: 'Surgery',
  Farmacología: 'Pharmacology',
  Nutrición: 'Nutrition',
  'Ingeniería Civil': 'Civil Engineering',
  'Ingeniería Mecánica': 'Mechanical Engineering',
  'Ingeniería Electrónica': 'Electronic Engineering',
  'Ingeniería en Sistemas Computacionales': 'Computer Systems Engineering',
  Pedagogía: 'Pedagogy',
  'Diseño Instruccional': 'Instructional Design',
  'Tecnología Educativa': 'Educational Technology',
  Agronomía: 'Agronomy',
  Zootecnia: 'Animal Science',
  'Medicina Veterinaria': 'Veterinary Medicine',
  Periodismo: 'Journalism',
  'Producción Audiovisual': 'Audiovisual Production',
  'Relaciones Públicas': 'Public Relations',

  // courses.json `subcategory` tags (not already covered above)
  'APIs y Automatización': 'APIs & Automation',
  'Anatomía y Fisiología': 'Anatomy & Physiology',
  'Atlas Visual': 'Visual Atlas',
  'Evaluación del Paciente': 'Patient Assessment',
  Aprendizaje: 'Learning',
  Canadá: 'Canada',
  Civil: 'Civil',
  Cultura: 'Culture',
  'Código Abierto': 'Open Source',
  'Eléctrica y Electrónica': 'Electrical & Electronics',
  Escritura: 'Writing',
  'Frontend Moderno': 'Modern Frontend',
  Fundamentos: 'Fundamentals',
  'Herramientas de Desarrollo': 'Development Tools',
  'Herramientas de IA': 'AI Tools',
  Herramientas: 'Tools',
  'Historia de la Programación': 'History of Programming',
  'Historia de las Matemáticas': 'History of Mathematics',
  Hábitos: 'Habits',
  Industrial: 'Industrial',
  Inglés: 'English',
  'Lenguajes de Programación': 'Programming Languages',
  Mecánica: 'Mechanics',
  Mujeres: 'Women',
  México: 'Mexico',
  Paradigmas: 'Paradigms',
  Patología: 'Pathology',
  'Primeros Auxilios': 'First Aid',
  'Psicología del Desarrollo': 'Developmental Psychology',
  'Salud Mental': 'Mental Health',
  Certificaciones: 'Certifications',
  'Seguridad Ofensiva': 'Offensive Security',
  'Seguridad Personal': 'Personal Security',
  'Software y Sistemas': 'Software & Systems',
  'Terminal y Sistemas': 'Terminal & Systems',
  'Historia de la IA': 'History of AI',
  'Modelos de IA': 'AI Models',
  'Actualidad de la IA': 'AI Today',
  'Ética de la IA': 'AI Ethics',
  'IA Generativa': 'Generative AI',
  'Creación de Apps con IA': 'Building Apps with AI',
  Linux: 'Linux',
  'Historia y Cultura': 'History & Culture',
  'Linux en Móvil': 'Linux on Mobile',
  'Administración de Sistemas': 'Systems Administration',
  'Terminal y Bash': 'Terminal & Bash',
  'Historia y Software Libre': 'History & Free Software',
  'Linux en Móvil (Termux)': 'Linux on Mobile (Termux)',
}

// Traducción al francés — solo los términos que usan la Academia de IA y la
// Academia de Medicina (a diferencia de CATEGORY_NAME_EN, que cubre las ~215
// categorías/temas de toda la app). Ampliar cuando otra página necesite más
// términos en francés.
export const CATEGORY_NAME_FR = {
  'Inteligencia Artificial': 'Intelligence Artificielle',
  Medicina: 'Médecine',
  'Herramientas de IA': "Outils d'IA",
  'Prompt Engineering': 'Prompt Engineering',
  'Anatomía y Fisiología': 'Anatomie et Physiologie',
  Patología: 'Pathologie',
  Farmacología: 'Pharmacologie',
  Neurociencia: 'Neurosciences',
  'Evaluación del Paciente': 'Évaluation du Patient',
  'Atlas Visual': 'Atlas Visuel',
  'Primeros Auxilios': 'Premiers Secours',
}

function tableFor(lang) {
  return lang === 'en' ? CATEGORY_NAME_EN : lang === 'fr' ? CATEGORY_NAME_FR : null
}

export function localizeCategoryName(name, lang) {
  const table = tableFor(lang)
  if (!table || !name) return name
  return table[name] ?? name
}

export function localizeTopics(topics, lang) {
  const table = tableFor(lang)
  if (!table || !topics) return topics
  return topics.map((t) => table[t] ?? t)
}
