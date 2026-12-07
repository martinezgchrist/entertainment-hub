import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Search, Heart, ExternalLink, Plus, X, Gamepad2, Clapperboard, Music2, Laugh, BookOpen, Lightbulb, Compass, Sparkles } from "lucide-react";
import "./styles.css";

const categories = [
  { id: "all", label: "Todo", icon: Compass },
  { id: "gaming", label: "Videojuegos", icon: Gamepad2 },
  { id: "movies", label: "Cine y series", icon: Clapperboard },
  { id: "music", label: "Música", icon: Music2 },
  { id: "humor", label: "Humor", icon: Laugh },
  { id: "tutorials", label: "Tutoriales", icon: BookOpen },
  { id: "curiosities", label: "Curiosidades", icon: Lightbulb },
];

const initialItems = [
  { id: 1, title: "Steam", category: "gaming", type: "Plataforma", description: "Descubre videojuegos, ofertas, reseñas y comunidades.", url: "https://store.steampowered.com/", tag: "Gaming" },
  { id: 2, title: "IGN Guides", category: "gaming", type: "Guías", description: "Guías, consejos y recorridos para tus videojuegos favoritos.", url: "https://www.ign.com/wikis", tag: "Gaming" },
  { id: 3, title: "IMDb", category: "movies", type: "Base de datos", description: "Explora películas, series, reparto, valoraciones y novedades.", url: "https://www.imdb.com/", tag: "Cine" },
  { id: 4, title: "Rotten Tomatoes", category: "movies", type: "Crítica", description: "Consulta críticas y valoraciones de películas y series.", url: "https://www.rottentomatoes.com/", tag: "Cine" },
  { id: 5, title: "Bandcamp", category: "music", type: "Música", description: "Encuentra artistas independientes y nuevos sonidos.", url: "https://bandcamp.com/", tag: "Música" },
  { id: 6, title: "NPR Music", category: "music", type: "Sesiones", description: "Sesiones en vivo, entrevistas y descubrimientos musicales.", url: "https://www.npr.org/music/", tag: "Música" },
  { id: 7, title: "9GAG", category: "humor", type: "Comunidad", description: "Memes, publicaciones y contenido ligero de internet.", url: "https://9gag.com/", tag: "Humor" },
  { id: 8, title: "freeCodeCamp", category: "tutorials", type: "Aprendizaje", description: "Tutoriales y cursos gratuitos de programación y tecnología.", url: "https://www.freecodecamp.org/", tag: "Aprende" },
  { id: 9, title: "YouTube", category: "tutorials", type: "Videos", description: "Explora tutoriales, canales y contenido audiovisual.", url: "https://www.youtube.com/", tag: "Videos" },
  { id: 10, title: "Atlas Obscura", category: "curiosities", type: "Exploración", description: "Lugares, historias y curiosidades poco conocidas.", url: "https://www.atlasobscura.com/", tag: "Curiosidades" },
  { id: 11, title: "TED-Ed", category: "curiosities", type: "Educación", description: "Videos animados y lecciones sobre ideas fascinantes.", url: "https://ed.ted.com/", tag: "Ideas" },
];

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const [items, setItems] = useState(() => readStorage("eh-items", initialItems));
  const [favorites, setFavorites] = useState(() => readStorage("eh-favorites", []));
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [showFavorites, setShowFavorites] = useState(false);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ title: "", url: "", category: "gaming", description: "" });

  const persistItems = (next) => {
    setItems(next);
    localStorage.setItem("eh-items", JSON.stringify(next));
  };

  const toggleFavorite = (id) => {
    const next = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
    setFavorites(next);
    localStorage.setItem("eh-favorites", JSON.stringify(next));
  };

  const visible = useMemo(() => items.filter((item) => {
    const matchesCategory = category === "all" || item.category === category;
    const matchesQuery = `${item.title} ${item.description} ${item.tag}`.toLowerCase().includes(query.toLowerCase());
    const matchesType = type === "all" || item.type === type;
    const matchesFavorites = !showFavorites || favorites.includes(item.id);
    return matchesCategory && matchesQuery && matchesType && matchesFavorites;
  }), [items, category, query, type, showFavorites, favorites]);

  const types = [...new Set(items.map((item) => item.type))];

  const addItem = (event) => {
    event.preventDefault();
    try {
      const parsed = new URL(form.url);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Protocolo no permitido");
    } catch {
      window.alert("Introduce una URL válida que comience con https:// o http://");
      return;
    }
    const next = [{ ...form, id: Date.now(), type: "Personalizado", tag: "Añadido por ti" }, ...items];
    persistItems(next);
    setForm({ title: "", url: "", category: "gaming", description: "" });
    setModal(false);
  };

  const removeItem = (id) => {
    if (window.confirm("¿Eliminar este recurso personalizado?")) {
      persistItems(items.filter((item) => item.id !== id));
      const nextFavorites = favorites.filter((favoriteId) => favoriteId !== id);
      setFavorites(nextFavorites);
      localStorage.setItem("eh-favorites", JSON.stringify(nextFavorites));
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Entertainment Hub, inicio">
          <span className="brand-mark"><Sparkles size={19} /></span>
          <span>entertainment<span className="brand-accent">hub</span></span>
        </a>
        <div className="top-actions">
          <button className={`icon-button ${showFavorites ? "active" : ""}`} onClick={() => setShowFavorites(!showFavorites)} title="Ver favoritos">
            <Heart size={18} /><span>Favoritos</span>
          </button>
          <button className="add-button" onClick={() => setModal(true)}><Plus size={17} /> Añadir recurso</button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="eyebrow"><span className="pulse" /> TU PUNTO DE ENCUENTRO DIGITAL</div>
          <h1>Todo el entretenimiento.<br /><span>En un solo lugar.</span></h1>
          <p>Descubre nuevos mundos, sonidos, historias e ideas. Explora lo que te gusta y encuentra algo nuevo.</p>
          <div className="search-wrap">
            <Search size={19} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="¿Qué te gustaría descubrir hoy?" aria-label="Buscar recursos" />
            <kbd>⌘ K</kbd>
          </div>
        </section>

        <section className="discover">
          <div className="section-heading">
            <div><span className="eyebrow muted">EXPLORA A TU MANERA</span><h2>Descubre contenido</h2></div>
            <span className="result-count">{visible.length} recursos</span>
          </div>
          <nav className="category-nav" aria-label="Categorías">
            {categories.map((item) => {
              const Icon = item.icon;
              return <button key={item.id} className={`category-chip ${category === item.id ? "selected" : ""}`} onClick={() => setCategory(item.id)}>
                <Icon size={16} />{item.label}
              </button>;
            })}
          </nav>
          <div className="filters">
            <span>Filtrar por tipo</span>
            <select value={type} onChange={(event) => setType(event.target.value)} aria-label="Filtrar por tipo">
              <option value="all">Todos los tipos</option>
              {types.map((itemType) => <option key={itemType} value={itemType}>{itemType}</option>)}
            </select>
            {showFavorites && <button className="clear-filter" onClick={() => setShowFavorites(false)}>Quitar filtro de favoritos <X size={14} /></button>}
          </div>

          {visible.length ? (
            <div className="resource-grid">
              {visible.map((item) => {
                const categoryInfo = categories.find((entry) => entry.id === item.category);
                const Icon = categoryInfo?.icon || Sparkles;
                return <article className="resource-card" key={item.id}>
                  <div className={`card-icon ${item.category}`}><Icon size={21} /></div>
                  <div className="card-meta"><span>{categoryInfo?.label || "Recurso"}</span><span className="dot">·</span><span>{item.type}</span></div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <div className="card-footer">
                    <span className="tag">{item.tag}</span>
                    <div className="card-actions">
                      <button className={`favorite ${favorites.includes(item.id) ? "favorited" : ""}`} onClick={() => toggleFavorite(item.id)} aria-label={favorites.includes(item.id) ? "Quitar de favoritos" : "Añadir a favoritos"}>
                        <Heart size={17} fill={favorites.includes(item.id) ? "currentColor" : "none"} />
                      </button>
                      <a className="visit" href={item.url} target="_blank" rel="noreferrer">Visitar <ExternalLink size={14} /></a>
                      {item.type === "Personalizado" && <button className="delete" onClick={() => removeItem(item.id)} aria-label="Eliminar recurso"><X size={15} /></button>}
                    </div>
                  </div>
                </article>;
              })}
            </div>
          ) : (
            <div className="empty">
              <Search size={26} /><h3>No encontramos resultados</h3><p>Prueba con otra búsqueda o cambia los filtros.</p>
              <button onClick={() => { setQuery(""); setCategory("all"); setType("all"); setShowFavorites(false); }}>Limpiar filtros</button>
            </div>
          )}
        </section>
      </main>

      <footer>
        <a className="brand small" href="#"><span className="brand-mark"><Sparkles size={15} /></span> entertainment<span className="brand-accent">hub</span></a>
        <span>Descubre. Explora. Disfruta.</span>
        <span>Los recursos enlazan a sus plataformas originales.</span>
      </footer>

      {modal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(false); }}>
        <form className="modal" onSubmit={addItem}>
          <div className="modal-head">
            <div><span className="eyebrow muted">AMPLÍA TU COLECCIÓN</span><h2>Añadir recurso</h2></div>
            <button type="button" className="icon-button" onClick={() => setModal(false)} aria-label="Cerrar"><X /></button>
          </div>
          <label>Nombre<input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Ej. Mi sitio favorito" /></label>
          <label>URL<input required type="url" value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} placeholder="https://" /></label>
          <label>Categoría<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
            {categories.filter((entry) => entry.id !== "all").map((entry) => <option value={entry.id} key={entry.id}>{entry.label}</option>)}
          </select></label>
          <label>Descripción<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="¿Qué podemos encontrar aquí?" /></label>
          <button className="add-button full" type="submit"><Plus size={17} /> Guardar recurso</button>
        </form>
      </div>}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
