import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Search, Heart, ExternalLink, Plus, X, Gamepad2, Clapperboard, Music2, Laugh, BookOpen, Lightbulb, Compass, Sparkles, LogIn, LogOut, Mic, MicOff, ExternalLink } from "lucide-react";
import { featuredContent, topicNames } from "./data/featuredContent";
import { topicVisuals } from "./data/visuals";
import { FeatureExperience, CategoryGallery } from "./VisualExperience";
import { supabase, isSupabaseConfigured } from "./lib/supabase";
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
  { id: "steam", title: "Steam", category: "gaming", type: "Plataforma", description: "Descubre videojuegos, ofertas, reseñas y comunidades.", url: "https://store.steampowered.com/", tag: "Gaming" },
  { id: "ign", title: "IGN Guides", category: "gaming", type: "Guías", description: "Guías, consejos y recorridos para tus videojuegos favoritos.", url: "https://www.ign.com/wikis", tag: "Gaming" },
  { id: "imdb", title: "IMDb", category: "movies", type: "Base de datos", description: "Explora películas, series, reparto, valoraciones y novedades.", url: "https://www.imdb.com/", tag: "Cine" },
  { id: "rotten", title: "Rotten Tomatoes", category: "movies", type: "Crítica", description: "Consulta críticas y valoraciones de películas y series.", url: "https://www.rottentomatoes.com/", tag: "Cine" },
  { id: "bandcamp", title: "Bandcamp", category: "music", type: "Música", description: "Encuentra artistas independientes y nuevos sonidos.", url: "https://bandcamp.com/", tag: "Música" },
  { id: "npr", title: "NPR Music", category: "music", type: "Sesiones", description: "Sesiones en vivo, entrevistas y descubrimientos musicales.", url: "https://www.npr.org/music/", tag: "Música" },
  { id: "9gag", title: "9GAG", category: "humor", type: "Comunidad", description: "Memes, publicaciones y contenido ligero de internet.", url: "https://9gag.com/", tag: "Humor" },
  { id: "freecodecamp", title: "freeCodeCamp", category: "tutorials", type: "Aprendizaje", description: "Tutoriales y cursos gratuitos de programación y tecnología.", url: "https://www.freecodecamp.org/", tag: "Aprende" },
  { id: "youtube", title: "YouTube", category: "tutorials", type: "Videos", description: "Explora tutoriales, canales y contenido audiovisual.", url: "https://www.youtube.com/", tag: "Videos" },
  { id: "atlas", title: "Atlas Obscura", category: "curiosities", type: "Exploración", description: "Lugares, historias y curiosidades poco conocidas.", url: "https://www.atlasobscura.com/", tag: "Curiosidades" },
  { id: "teded", title: "TED-Ed", category: "curiosities", type: "Educación", description: "Videos animados y lecciones sobre ideas fascinantes.", url: "https://ed.ted.com/", tag: "Ideas" },
];
const baseItems = [...initialItems, ...featuredContent];
const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value));
const readStorage = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };

function App() {
  const [items, setItems] = useState(() => { const stored = readStorage("eh-items", []); const urls = new Set(stored.map((item) => item.url)); return [...stored, ...baseItems.filter((item) => !urls.has(item.url))]; });
  const [favorites, setFavorites] = useState(() => readStorage("eh-favorites", []));
  const [user, setUser] = useState(null);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const recognitionRef = React.useRef(null);
  const [type, setType] = useState("all");
  const [showFavorites, setShowFavorites] = useState(false);
  const [modal, setModal] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ email: "", password: "" });
  const [authMessage, setAuthMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: "", url: "", category: "gaming", description: "" });

  const loadCloudData = async (sessionUser) => {
    if (!supabase || !sessionUser) return;
    const [{ data: resourceData, error: resourceError }, { data: favoriteData, error: favoriteError }] = await Promise.all([
      supabase.from("resources").select("*").order("created_at", { ascending: false }),
      supabase.from("favorites").select("resource_id").eq("user_id", sessionUser.id)
    ]);
    if (!resourceError && resourceData) {
      const cloudUrls = new Set(resourceData.map((item) => item.url));
      setItems([...resourceData, ...baseItems.filter((item) => !cloudUrls.has(item.url))]);
    }
    if (!favoriteError && favoriteData) {
      const localFavorites = readStorage("eh-favorites", []).filter((id) => !isUuid(id));
      setFavorites([...localFavorites, ...favoriteData.map((row) => row.resource_id)]);
    }
  };

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const current = data.session?.user ?? null;
      setUser(current);
      if (current) loadCloudData(current);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const current = session?.user ?? null;
      setUser(current);
      if (current) loadCloudData(current);
      else setFavorites(readStorage("eh-favorites", []));
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const persistLocalItems = (next) => { setItems(next); localStorage.setItem("eh-items", JSON.stringify(next)); };
  const toggleFavorite = async (id) => {
    if (user && supabase && isUuid(id)) {
      const exists = favorites.includes(id);
      const result = exists
        ? await supabase.from("favorites").delete().eq("user_id", user.id).eq("resource_id", id)
        : await supabase.from("favorites").insert({ user_id: user.id, resource_id: id });
      if (result.error) { window.alert(result.error.message); return; }
      setFavorites((current) => exists ? current.filter((x) => x !== id) : [...current, id]);
    } else {
      const next = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
      setFavorites(next);
      localStorage.setItem("eh-favorites", JSON.stringify(next));
    }
  };
  const visible = useMemo(() => items.filter((item) => {
    const matchesCategory = category === "all" || item.category === category;
    const matchesQuery = `${item.title} ${item.description} ${item.tag || ""} ${item.topic || ""} ${item.type || ""}`.toLowerCase().includes(query.toLowerCase());
    const matchesTopic = topic === "all" || item.topic === topic;
    return matchesCategory && matchesTopic && matchesQuery && (type === "all" || item.type === type) && (!showFavorites || favorites.includes(item.id));
  }), [items, category, topic, query, type, showFavorites, favorites]);
  const types = [...new Set(items.map((item) => item.type))];
  const startVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setVoiceMessage("La búsqueda por voz no está disponible en este navegador. Prueba Chrome o Edge."); return; }
    if (listening) { recognitionRef.current?.stop(); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = "es-PE"; recognition.interimResults = true; recognition.continuous = false;
    recognition.onstart = () => { setListening(true); setVoiceMessage("Te escucho…"); };
    recognition.onresult = (event) => { const transcript = Array.from(event.results).map((result) => result[0].transcript).join(" "); setQuery(transcript); };
    recognition.onerror = () => setVoiceMessage("No se pudo reconocer la voz. Puedes intentarlo nuevamente.");
    recognition.onend = () => { setListening(false); setVoiceMessage(""); };
    recognitionRef.current = recognition; recognition.start();
  };
  useEffect(() => {
    const handleShortcut = (event) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); document.querySelector(".search-wrap input")?.focus(); } };
    window.addEventListener("keydown", handleShortcut); return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const submitAuth = async (event) => {
    event.preventDefault();
    if (!supabase) { setAuthMessage("La conexión con Supabase aún no está disponible. Puedes explorar el contenido mientras se completa la configuración."); return; }
    setBusy(true); setAuthMessage("");
    const result = authMode === "login"
      ? await supabase.auth.signInWithPassword(authForm)
      : await supabase.auth.signUp(authForm);
    setBusy(false);
    if (result.error) setAuthMessage(result.error.message);
    else if (authMode === "signup" && !result.data.session) setAuthMessage("Cuenta creada. Revisa tu correo para confirmar el registro.");
    else { setAuthOpen(false); setAuthForm({ email: "", password: "" }); }
  };
  const addItem = async (event) => {
    event.preventDefault();
    if (!user || !supabase) { setAuthOpen(true); setAuthMessage("Inicia sesión para publicar un recurso compartido."); return; }
    try { const parsed = new URL(form.url); if (!["http:", "https:"].includes(parsed.protocol)) throw new Error(); }
    catch { window.alert("Introduce una URL válida que comience con https:// o http://"); return; }
    const payload = { ...form, type: "Personalizado", tag: "Comunidad", created_by: user.id };
    const { data, error } = await supabase.from("resources").insert(payload).select().single();
    if (error) { window.alert(error.message); return; }
    setItems((current) => [data, ...current]);
    setForm({ title: "", url: "", category: "gaming", description: "" }); setModal(false);
  };
  const removeItem = async (item) => {
    if (!user || item.created_by !== user.id) return;
    if (!window.confirm("¿Eliminar este recurso?")) return;
    const { error } = await supabase.from("resources").delete().eq("id", item.id);
    if (error) { window.alert(error.message); return; }
    setItems((current) => current.filter((x) => x.id !== item.id));
  };

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" aria-label="Entertainment Hub, inicio"><span className="brand-mark"><Sparkles size={19} /></span><span>entertainment<span className="brand-accent">hub</span></span></a>
      <div className="top-actions">
        <button className={`icon-button ${showFavorites ? "active" : ""}`} onClick={() => setShowFavorites(!showFavorites)} title="Ver favoritos"><Heart size={18}/><span>Favoritos</span></button>
        {user ? <button className="icon-button" onClick={() => supabase.auth.signOut()} title={user.email}><LogOut size={17}/><span>Salir</span></button> : <button className="icon-button" onClick={() => setAuthOpen(true)}><LogIn size={17}/><span>Ingresar</span></button>}
        <button className="add-button" onClick={() => user ? setModal(true) : setAuthOpen(true)}><Plus size={17}/> Añadir recurso</button>
      </div>
    </header>
    <main>
      <FeatureExperience onExplore={(name) => { setCategory("all"); setTopic(name); document.querySelector(".discover")?.scrollIntoView({ behavior: "smooth" }); }} />
      <section className="intro-search"><div><span className="eyebrow muted">TU PUNTO DE ENCUENTRO DIGITAL</span><h2>¿Qué te gustaría descubrir?</h2></div><div className="search-wrap"><Search size={19}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Busca juegos, lore, tutoriales, arquitectura…" aria-label="Buscar recursos"/><kbd>⌘ K</kbd><button type="button" className={"voice-button " + (listening ? "recording" : "")} onClick={startVoiceSearch} title={listening ? "Detener búsqueda por voz" : "Buscar por voz"} aria-label="Buscar por voz">{listening ? <MicOff size={18}/> : <Mic size={18}/>}</button></div>{voiceMessage && <p className="voice-message" role="status">{voiceMessage}</p>}</section>
      <section className="discover">
        <div className="section-heading"><div><span className="eyebrow muted">EXPLORA A TU MANERA</span><h2>Descubre contenido</h2></div><span className="result-count">{visible.length} recursos</span></div>
        <CategoryGallery categories={categories} activeCategory={category} onSelect={(id) => { setCategory(id); setTopic("all"); }} />
        <div className="topic-area"><span className="topic-label">TEMAS DESTACADOS</span><div className="topic-nav"><button className={`topic-chip ${topic==="all"?"selected":""}`} onClick={()=>setTopic("all")}>Todos los temas</button>{topicNames.map((name)=><button key={name} className={`topic-chip ${topic===name?"selected":""}`} onClick={()=>setTopic(topic===name?"all":name)}>{name}</button>)}</div></div>
        <div className="filters"><span>Filtrar por tipo</span><select value={type} onChange={(e)=>setType(e.target.value)}><option value="all">Todos los tipos</option>{types.map((t)=><option key={t}>{t}</option>)}</select>{showFavorites&&<button className="clear-filter" onClick={()=>setShowFavorites(false)}>Quitar filtro de favoritos <X size={14}/></button>}</div>
        {visible.length ? <div className="resource-grid">{visible.map((item)=>{const categoryInfo=categories.find((entry)=>entry.id===item.category);const Icon=categoryInfo?.icon||Sparkles;return <article className="resource-card" key={item.id}>
          <div className="resource-image" style={{ backgroundImage: 'linear-gradient(0deg, rgba(9,12,18,.78), rgba(9,12,18,.02)), url("' + (topicVisuals[item.topic] || "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1000&q=85") + '")' }}><span className="image-category">{item.topic || categoryInfo?.label || "Descubre"}</span><span className="image-open"><ExternalLink size={15}/></span></div><div className="card-meta"><span>{categoryInfo?.label||"Recurso"}</span><span className="dot">·</span><span>{item.type}</span></div><h3>{item.title}</h3><p>{item.description}</p>
          <div className="card-footer"><span className="tag">{item.tag||"Comunidad"}</span><div className="card-actions"><button className={`favorite ${favorites.includes(item.id)?"favorited":""}`} onClick={()=>toggleFavorite(item.id)} aria-label="Favorito"><Heart size={17} fill={favorites.includes(item.id)?"currentColor":"none"}/></button><a className="visit" href={item.url} target="_blank" rel="noreferrer">{item.format === "video" ? "Ver videos" : "Visitar"} <ExternalLink size={14}/></a>{user&&item.created_by===user.id&&<button className="delete" onClick={()=>removeItem(item)} aria-label="Eliminar recurso"><X size={15}/></button>}</div></div>
        </article>;})}</div> : <div className="empty"><Search size={26}/><h3>No encontramos resultados</h3><p>Prueba con otra búsqueda o cambia los filtros.</p><button onClick={()=>{setQuery("");setCategory("all");setTopic("all");setType("all");setShowFavorites(false);}}>Limpiar filtros</button></div>}
      </section>
    </main>
    <footer><a className="brand small" href="#"><span className="brand-mark"><Sparkles size={15}/></span> entertainment<span className="brand-accent">hub</span></a><span>Descubre. Explora. Disfruta.</span><span>{isSupabaseConfigured ? "Sincronización con Supabase habilitada" : "Modo local: configura Supabase para sincronizar"}</span></footer>
    {authOpen&&<div className="modal-backdrop" onMouseDown={(e)=>{if(e.target===e.currentTarget)setAuthOpen(false);}}><form className="modal" onSubmit={submitAuth}>
      <div className="modal-head"><div><span className="eyebrow muted">TU CUENTA</span><h2>{authMode==="login"?"Iniciar sesión":"Crear cuenta"}</h2></div><button type="button" className="icon-button" onClick={()=>setAuthOpen(false)}><X/></button></div>
      <label>Correo electrónico<input type="email" required value={authForm.email} onChange={(e)=>setAuthForm({...authForm,email:e.target.value})} placeholder="correo@ejemplo.com"/></label>
      <label>Contraseña<input type="password" required minLength={6} value={authForm.password} onChange={(e)=>setAuthForm({...authForm,password:e.target.value})} placeholder="Mínimo 6 caracteres"/></label>
      {authMessage&&<p style={{color:"#c6fa9c",fontSize:12}}>{authMessage}</p>}
      <button className="add-button full" disabled={busy} type="submit">{busy?"Procesando...":authMode==="login"?"Ingresar":"Crear cuenta"}</button>
      <p style={{color:"#9aa2b2",fontSize:12,textAlign:"center"}}>{authMode==="login"?"¿No tienes cuenta?":"¿Ya tienes cuenta?"} <button type="button" className="clear-filter" onClick={()=>{setAuthMode(authMode==="login"?"signup":"login");setAuthMessage("");}}>{authMode==="login"?"Regístrate":"Inicia sesión"}</button></p>
    </form></div>}
    {modal&&<div className="modal-backdrop" onMouseDown={(e)=>{if(e.target===e.currentTarget)setModal(false);}}><form className="modal" onSubmit={addItem}>
      <div className="modal-head"><div><span className="eyebrow muted">AMPLÍA TU COLECCIÓN</span><h2>Añadir recurso</h2></div><button type="button" className="icon-button" onClick={()=>setModal(false)}><X/></button></div>
      <label>Nombre<input required value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})} placeholder="Ej. Mi sitio favorito"/></label>
      <label>URL<input required type="url" value={form.url} onChange={(e)=>setForm({...form,url:e.target.value})} placeholder="https://"/></label>
      <label>Categoría<select value={form.category} onChange={(e)=>setForm({...form,category:e.target.value})}>{categories.filter((entry)=>entry.id!=="all").map((entry)=><option value={entry.id} key={entry.id}>{entry.label}</option>)}</select></label>
      <label>Descripción<textarea value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} placeholder="¿Qué podemos encontrar aquí?"/></label>
      <button className="add-button full" type="submit"><Plus size={17}/> Guardar recurso</button>
    </form></div>}
  </div>;
}
createRoot(document.getElementById("root")).render(<App />);
