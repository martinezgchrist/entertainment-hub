// Imágenes editoriales: cada categoría y tema usa una fotografía relacionada
// con el contenido que representa. Mantener las claves sincronizadas con
// categories y topicNames de la aplicación.
export const categoryVisuals = {
  all: { image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=85", note: "Una selección de todos los universos" },
  gaming: { image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1000&q=85", note: "Videojuegos, consolas y mundos interactivos" },
  movies: { image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=85", note: "Películas, series y lenguaje audiovisual" },
  music: { image: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=1000&q=85", note: "Artistas, instrumentos y producción musical" },
  humor: { image: "https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=1000&q=85", note: "Comedia, memes y cultura de internet" },
  tutorials: { image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=85", note: "Aprendizaje, guías y conocimiento práctico" },
  curiosities: { image: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1000&q=85", note: "Ciencia, historia e ideas sorprendentes" },
};

export const topicVisuals = {
  Warhammer: "https://images.unsplash.com/photo-1608889175123-8ee362201f81?auto=format&fit=crop&w=1000&q=85",
  Sekiro: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=85",
  "Spider-Man": "https://images.unsplash.com/photo-1635863138275-d9b33299680b?auto=format&fit=crop&w=1000&q=85",
  "GTA VI": "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1000&q=85",
  "Fórmula 1": "https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=1600&q=90",
  "Red Dead": "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=1000&q=85",
  "Otros juegos": "https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?auto=format&fit=crop&w=1000&q=85",
  Arquitectura: "https://images.unsplash.com/photo-1487958449943-2429e8be8625?auto=format&fit=crop&w=1000&q=85",
};

export const heroSlides = [
  { eyebrow: "MUNDOS QUE TE ATRAPAN", title: "Explora nuevos universos.", subtitle: "Del grimdark de Warhammer a los desafíos de Sekiro. Encuentra historias, guías y contenido que vale la pena.", image: topicVisuals.Warhammer, topic: "Warhammer", cta: "Explorar videojuegos" },
  { eyebrow: "VELOCIDAD · INGENIERÍA · ADRENALINA", title: "La pasión va a toda velocidad.", subtitle: "Tecnología, aerodinámica, circuitos y análisis para quienes viven la Fórmula 1.", image: topicVisuals["Fórmula 1"], topic: "Fórmula 1", cta: "Explorar Fórmula 1" },
  { eyebrow: "DISEÑO · ESPACIO · CREATIVIDAD", title: "La arquitectura también se descubre.", subtitle: "Ideas, proyectos, BIM, visualización y conocimiento para mirar el espacio de otra manera.", image: topicVisuals.Arquitectura, topic: "Arquitectura", cta: "Explorar arquitectura" },
];
