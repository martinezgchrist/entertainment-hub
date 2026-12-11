import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Search, Heart, ExternalLink, Plus, X, Gamepad2, Clapperboard, Music2, Laugh, BookOpen, Lightbulb, Compass, Sparkles, LogIn, LogOut, Mic, MicOff, Download, Crown, ShieldCheck, Lock, ArrowUpRight, Wrench, LayoutDashboard, Users, BookOpenCheck, Settings, RefreshCw, Shield, UserCog } from "lucide-react";
import { featuredContent, topicFolders, topicResources, learningPaths } from "./data/featuredContent";
import { categoryVisuals, topicVisuals } from "./data/visuals";
import { FeatureExperience, CategoryGallery } from "./VisualExperience";
import AdminEditorialManager from "./AdminEditorialManager";
import MonetizationManager from "./MonetizationManager";
import PublicAdSlot from "./PublicAdSlot";
import EditorialMediaLibrary from "./EditorialMediaLibrary";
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
  { id: "steam", title: "Steam", category: "gaming", topic: "Juegos de PC", type: "Plataforma", description: "Descubre videojuegos, ofertas, reseñas y comunidades.", url: "https://store.steampowered.com/", tag: "Gaming" },
  { id: "ign", title: "IGN Guides", category: "gaming", topic: "Guías y walkthroughs", type: "Guías", description: "Guías, consejos y recorridos para tus videojuegos favoritos.", url: "https://www.ign.com/wikis", tag: "Gaming" },
  { id: "imdb", title: "IMDb", category: "movies", topic: "Películas y series", type: "Base de datos", description: "Explora películas, series, reparto, valoraciones y novedades.", url: "https://www.imdb.com/", tag: "Cine" },
  { id: "rotten", title: "Rotten Tomatoes", category: "movies", topic: "Crítica cinematográfica", type: "Crítica", description: "Consulta críticas y valoraciones de películas y series.", url: "https://www.rottentomatoes.com/", tag: "Cine" },
  { id: "bandcamp", title: "Bandcamp", category: "music", topic: "Música independiente", type: "Música", description: "Encuentra artistas independientes y nuevos sonidos.", url: "https://bandcamp.com/", tag: "Música" },
  { id: "npr", title: "NPR Music", category: "music", topic: "Sesiones en vivo", type: "Sesiones", description: "Sesiones en vivo, entrevistas y descubrimientos musicales.", url: "https://www.npr.org/music/", tag: "Música" },
  { id: "9gag", title: "9GAG", category: "humor", topic: "Memes y cultura digital", type: "Comunidad", description: "Memes, publicaciones y contenido ligero de internet.", url: "https://9gag.com/", tag: "Humor" },
  { id: "freecodecamp", title: "freeCodeCamp", category: "tutorials", topic: "Programación", type: "Aprendizaje", description: "Tutoriales y cursos gratuitos de programación y tecnología.", url: "https://www.freecodecamp.org/", tag: "Aprende" },
  { id: "youtube", title: "YouTube", category: "tutorials", topic: "Video tutoriales", type: "Videos", description: "Explora tutoriales, canales y contenido audiovisual.", url: "https://www.youtube.com/", tag: "Videos" },
  { id: "atlas", title: "Atlas Obscura", category: "curiosities", topic: "Lugares e historias insólitas", type: "Exploración", description: "Lugares, historias y curiosidades poco conocidas.", url: "https://www.atlasobscura.com/", tag: "Curiosidades" },
  { id: "teded", title: "TED-Ed", category: "curiosities", topic: "Ciencia e ideas", type: "Educación", description: "Videos animados y lecciones sobre ideas fascinantes.", url: "https://ed.ted.com/", tag: "Ideas" },
];

const appLibrary = [
  { name: "Everything", kind: "Búsqueda", description: "Buscador ultrarrápido de archivos para Windows.", url: "https://www.voidtools.com/", platform: "Windows" },
  { name: "PowerToys", kind: "Productividad", description: "Utilidades de Microsoft para mejorar el flujo de trabajo.", url: "https://learn.microsoft.com/windows/powertoys/", platform: "Windows" },
  { name: "ShareX", kind: "Captura", description: "Capturas, grabación de pantalla y automatización.", url: "https://getsharex.com/", platform: "Windows" },
  { name: "Blender", kind: "Creatividad 3D", description: "Modelado, animación y renderizado 3D de código abierto.", url: "https://www.blender.org/download/", platform: "Windows · macOS · Linux" },
  { name: "OBS Studio", kind: "Streaming", description: "Grabación y transmisión de video.", url: "https://obsproject.com/download", platform: "Windows · macOS · Linux" },
  { name: "Steam", kind: "Juegos", description: "Cliente y tienda digital para descubrir e instalar juegos.", url: "https://store.steampowered.com/about/", platform: "Windows · macOS · Linux" },
  { name: "Epic Games Launcher", kind: "Juegos", description: "Launcher de juegos, títulos gratuitos y biblioteca.", url: "https://store.epicgames.com/download", platform: "Windows · macOS" },
  { name: "GOG GALAXY", kind: "Juegos", description: "Biblioteca y launcher para organizar tus juegos.", url: "https://www.gog.com/galaxy", platform: "Windows · macOS" }
];
const premiumPicks = [
  { title: "Kit de descubrimiento digital", category: "Curaduría", description: "Herramientas, sitios y recursos seleccionados para explorar mejor internet." },
  { title: "Radar de juegos indie", category: "Gaming", description: "Juegos independientes, demos y joyas poco conocidas." },
  { title: "Cine de culto: rutas para explorar", category: "Cine", description: "Recorridos de películas por director, movimiento y temática." },
  { title: "Laboratorio creativo", category: "Creatividad", description: "Recursos de diseño, 3D, arquitectura digital y herramientas creativas." },
  { title: "Guías prácticas sin ruido", category: "Aprendizaje", description: "Tutoriales seleccionados y rutas de aprendizaje compactas." },
  { title: "Archivo de hallazgos", category: "Curiosidades", description: "Historias, canales y proyectos sorprendentes seleccionados." }
];

const baseItems = [...initialItems, ...featuredContent];
const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value));
const readStorage = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };

const renderEditorialBody = (body, className = "published-editorial-body") => {
  if (!body) return null;
  const lines = body.split("\n");
  const blocks = [];
  let list = [];
  const flushList = () => {
    if (list.length) { blocks.push(<ul key={"list-" + blocks.length}>{list.map((item, index) => <li key={index}>{item}</li>)}</ul>); list = []; }
  };
  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line) { flushList(); return; }
    if (line.startsWith("- ") || line.startsWith("* ")) { list.push(line.slice(2)); return; }
    flushList();
    if (line.startsWith("## ")) blocks.push(<h5 key={index}>{line.slice(3)}</h5>);
    else if (line.startsWith("# ")) blocks.push(<h4 key={index}>{line.slice(2)}</h4>);
    else if (line.startsWith("> ")) blocks.push(<blockquote key={index}>{line.slice(2)}</blockquote>);
    else blocks.push(<p key={index}>{line}</p>);
  });
  flushList();
  return <div className={className}>{blocks}</div>;
};



function AdminDashboard() {
  const [tab, setTab] = useState("overview");
  const [users, setUsers] = useState([]);
  const [resources, setResources] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [activity, setActivity] = useState([]);
  const [editorial, setEditorial] = useState([]);
  const [paths, setPaths] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ users: 0, admins: 0, resources: 0, premium: 0 });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("");
  const [busyId, setBusyId] = useState("");
  const load = async () => {
    if (!supabase) return;
    setLoading(true); setMessage("");
    const [u,r,s,a,e,p,t] = await Promise.all([
      supabase.from("profiles").select("id,email,role,created_at").order("created_at",{ascending:false}),
      supabase.from("resources").select("id,title,category,type,description,url,created_by,created_at").order("created_at",{ascending:false}),
      supabase.from("subscriptions").select("user_id,status,plan_amount,currency,current_period_end,created_at").order("created_at",{ascending:false}),
      supabase.from("admin_activity").select("id,actor_email,action,target_email,details,created_at").order("created_at",{ascending:false}).limit(30),
      supabase.from("editorial_content").select("*").order("sort_order").order("created_at",{ascending:false}),
      supabase.from("learning_paths").select("*").order("created_at",{ascending:false}),
      supabase.from("admin_tasks").select("*").order("created_at",{ascending:false})
    ]);
    const errors=[u,r,s,a,e,p,t].filter(x=>x?.error);
    if(errors.length) setMessage("Algunos módulos no pudieron cargarse: "+errors.map(x=>x.error.message).join(" · "));
    const us=u.data||[], rs=r.data||[], ss=s.data||[];
    setUsers(us); setResources(rs); setSubscriptions(ss); setActivity(a.data||[]); setEditorial(e?.data||[]); setPaths(p?.data||[]); setTasks(t?.data||[]);
    setStats({users:us.length,admins:us.filter(x=>x.role==="admin").length,resources:rs.length,premium:ss.filter(x=>x.status==="authorized").length});
    setLoading(false);
  };
  useEffect(()=>{load();},[]);
  const setRole=async(id,role)=>{
    if(!window.confirm("¿Confirmas cambiar el rol de esta cuenta a "+role+"?")) return;
    setBusyId(id); setMessage("");
    const {error}=await supabase.rpc("admin_set_user_role",{target_user_id:id,new_role:role});
    if(error) setMessage("No se pudo cambiar el rol: "+error.message);
    else {setUsers(v=>v.map(x=>x.id===id?{...x,role}:x));setMessage("Rol actualizado correctamente.");}
    setBusyId("");
  };
  const editResource=async(item)=>{
    const title=window.prompt("Nombre del recurso:",item.title); if(title===null)return;
    const description=window.prompt("Descripción:",item.description||""); if(description===null)return;
    const url=window.prompt("URL:",item.url); if(url===null)return;
    try { const parsed=new URL(url); if(!["http:","https:"].includes(parsed.protocol)) throw new Error(); }
    catch {setMessage("La URL debe comenzar con http:// o https://.");return;}
    const {error}=await supabase.from("resources").update({title:title.trim(),description,url}).eq("id",item.id);
    if(error)setMessage("No se pudo editar el recurso: "+error.message);
    else {setResources(v=>v.map(x=>x.id===item.id?{...x,title:title.trim(),description,url}:x));setMessage("Recurso actualizado.");}
  };
  const deleteResource=async(item)=>{
    if(!window.confirm('¿Eliminar "'+item.title+'" de la biblioteca? Esta acción no se puede deshacer.'))return;
    const {error}=await supabase.from("resources").delete().eq("id",item.id);
    if(error)setMessage("No se pudo eliminar: "+error.message);
    else {setResources(v=>v.filter(x=>x.id!==item.id));setMessage("Recurso eliminado.");}
  };
  const filteredUsers=users.filter(x=>(x.email||"").toLowerCase().includes(filter.toLowerCase()));
  const filteredResources=resources.filter(x=>(x.title+" "+x.category+" "+x.description).toLowerCase().includes(filter.toLowerCase()));
  const date=(value)=>value?new Date(value).toLocaleString("es-PE",{dateStyle:"medium",timeStyle:"short"}):"—";
  return <section className="admin-dashboard">
    <div className="admin-hero"><div><span className="eyebrow muted">CENTRO DE CONTROL</span><h1>Administración</h1><p>Gestiona cuentas, biblioteca, membresías y actividad de Entertainment Hub.</p></div><button className="admin-refresh" onClick={load}><RefreshCw size={15}/> Actualizar datos</button></div>
    {message&&<p className="admin-feedback" role="status">{message}</p>}
    <div className="admin-stat-grid">
      <article className="admin-stat"><span>Usuarios registrados</span><strong>{stats.users}</strong><small>Cuentas con perfil</small></article>
      <article className="admin-stat"><span>Administradores</span><strong>{stats.admins}</strong><small>Acceso de control total</small></article>
      <article className="admin-stat"><span>Recursos publicados</span><strong>{stats.resources}</strong><small>Elementos en la biblioteca</small></article>
      <article className="admin-stat"><span>Premium activo</span><strong>{stats.premium}</strong><small>Suscripciones autorizadas</small></article>
    </div>
    <nav className="admin-tabs" aria-label="Módulos de administración">
      {[["overview","Resumen"],["tasks","Seguimiento"],["users","Usuarios y roles"],["resources","Biblioteca"],["editorial","Contenido"],["media","Biblioteca multimedia"],["paths","Rutas"],["subscriptions","Membresías"],["monetization","Monetización"],["activity","Actividad"]].map(([id,label])=><button key={id} className={tab===id?"active":""} onClick={()=>{setTab(id);setFilter("");}}>{label}</button>)}
    </nav>
    {loading?<p className="admin-empty">Cargando información de la plataforma…</p>:<>
      {tab==="overview"&&<div className="admin-overview-grid">
        <section className="admin-section"><div className="admin-section-head"><div><h2>Estado de la plataforma</h2><p>Indicadores obtenidos de Supabase.</p></div><span className="admin-live"><i/> Conectado</span></div><div className="admin-overview-list"><div><span>Perfiles de usuario</span><strong>{stats.users}</strong></div><div><span>Recursos disponibles</span><strong>{stats.resources}</strong></div><div><span>Suscripciones registradas</span><strong>{subscriptions.length}</strong></div><div><span>Administradores activos</span><strong>{stats.admins}</strong></div></div></section>
        <section className="admin-section"><div className="admin-section-head"><div><h2>Acciones disponibles</h2><p>Operaciones de administración actuales.</p></div></div><ul className="admin-action-list"><li>Asignar y retirar roles de administrador, editor y miembro</li><li>Marcar cuentas como suspendidas para restringir contribuciones</li><li>Editar y retirar recursos de la biblioteca</li><li>Consultar el estado de las membresías Premium</li><li>Revisar el registro de cambios administrativos</li></ul></section>
      </div>}
      {tab==="tasks"&&<section className="admin-section"><div className="admin-section-head"><div><h2>Seguimiento del proyecto</h2><p>Controla tareas, responsables, prioridades y fechas de entrega.</p></div><span>{tasks.filter(x=>x.status!=="done").length} pendientes</span></div><div className="admin-toolbar"><input className="admin-search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Buscar tarea…"/><button onClick={async()=>{const title=window.prompt("Nombre de la tarea");if(!title?.trim())return;const description=window.prompt("Descripción y resultado esperado","")??"";const priority=window.prompt("Prioridad: low, medium o high","medium")||"medium";if(!["low","medium","high"].includes(priority)){setMessage("Prioridad no válida.");return;}const due=window.prompt("Fecha límite (AAAA-MM-DD, opcional)","")||null;if(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due)){setMessage("La fecha debe usar el formato AAAA-MM-DD.");return;}const {data,error}=await supabase.from("admin_tasks").insert({title:title.trim(),description,priority,due_date:due,created_by:(await supabase.auth.getUser()).data.user?.id}).select().single();if(error)setMessage("No se pudo crear la tarea: "+error.message);else{setTasks(v=>[data,...v]);setMessage("Tarea agregada al seguimiento.");}}}><Plus size={14}/> Nueva tarea</button></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Tarea</th><th>Prioridad</th><th>Responsable</th><th>Fecha límite</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{tasks.filter(x=>(x.title+" "+x.description).toLowerCase().includes(filter.toLowerCase())).map(x=><tr key={x.id}><td><strong>{x.title}</strong><small>{x.description||"Sin descripción"}</small></td><td><select value={x.priority} onChange={async ev=>{const priority=ev.target.value;const {error}=await supabase.from("admin_tasks").update({priority,updated_at:new Date().toISOString()}).eq("id",x.id);if(error)setMessage(error.message);else setTasks(v=>v.map(y=>y.id===x.id?{...y,priority}:y));}}><option value="low">Baja</option><option value="medium">Media</option><option value="high">Alta</option></select></td><td><select value={x.assigned_to||""} onChange={async ev=>{const assigned_to=ev.target.value||null;const {error}=await supabase.from("admin_tasks").update({assigned_to,updated_at:new Date().toISOString()}).eq("id",x.id);if(error)setMessage(error.message);else setTasks(v=>v.map(y=>y.id===x.id?{...y,assigned_to}:y));}}><option value="">Sin asignar</option>{users.filter(u=>["admin","editor"].includes(u.role)).map(u=><option key={u.id} value={u.id}>{u.email||u.id}</option>)}</select></td><td>{x.due_date||"—"}</td><td><select value={x.status} onChange={async ev=>{const status=ev.target.value;const {error}=await supabase.from("admin_tasks").update({status,updated_at:new Date().toISOString()}).eq("id",x.id);if(error)setMessage(error.message);else setTasks(v=>v.map(y=>y.id===x.id?{...y,status}:y));}}><option value="todo">Pendiente</option><option value="in_progress">En curso</option><option value="blocked">Bloqueada</option><option value="done">Completada</option></select></td><td><div className="admin-row-actions"><button onClick={async()=>{const title=window.prompt("Tarea",x.title);if(title===null)return;const description=window.prompt("Descripción",x.description||"");if(description===null)return;const {error}=await supabase.from("admin_tasks").update({title:title.trim(),description,updated_at:new Date().toISOString()}).eq("id",x.id);if(error)setMessage(error.message);else setTasks(v=>v.map(y=>y.id===x.id?{...y,title:title.trim(),description}:y));}}>Editar</button><button className="danger" onClick={async()=>{if(!window.confirm("¿Eliminar esta tarea del seguimiento?"))return;const {error}=await supabase.from("admin_tasks").delete().eq("id",x.id);if(error)setMessage(error.message);else setTasks(v=>v.filter(y=>y.id!==x.id));}}>Eliminar</button></div></td></tr>)}</tbody></table>{!tasks.length&&<p className="admin-empty">Todavía no hay tareas. Crea la primera para iniciar el seguimiento.</p>}</div><p className="admin-note">Las tareas se guardan en Supabase y solo los administradores pueden consultarlas y gestionarlas.</p></section>}
      {tab==="users"&&<section className="admin-section"><div className="admin-section-head"><div><h2>Usuarios y permisos</h2><p>Los cambios de rol se aplican mediante una función protegida en la base de datos.</p></div><span>{users.length} cuentas</span></div><input className="admin-search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Buscar por correo…"/><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Cuenta</th><th>Registro</th><th>Rol</th></tr></thead><tbody>{filteredUsers.map(x=><tr key={x.id}><td><strong>{x.email||"Sin correo"}</strong><small>{x.id}</small></td><td>{date(x.created_at)}</td><td><select value={x.role} disabled={busyId===x.id} onChange={e=>setRole(x.id,e.target.value)}><option value="admin">Administrador</option><option value="editor">Editor</option><option value="member">Miembro</option><option value="suspended">Suspendido</option></select></td></tr>)}</tbody></table>{!filteredUsers.length&&<p className="admin-empty">No hay cuentas que coincidan con la búsqueda.</p>}</div><p className="admin-note">Una cuenta suspendida conserva sus credenciales, pero la aplicación cierra su sesión y las políticas de la base de datos bloquean las operaciones de escritura protegidas; la cuenta no se elimina.</p></section>}
      {tab==="resources"&&<section className="admin-section"><div className="admin-section-head"><div><h2>Moderación de biblioteca</h2><p>Edita o elimina recursos publicados por la comunidad y el equipo.</p></div><span>{resources.length} recursos</span></div><input className="admin-search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Buscar recurso, descripción o categoría…"/><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Recurso</th><th>Categoría</th><th>Fecha</th><th>Acciones</th></tr></thead><tbody>{filteredResources.map(x=><tr key={x.id}><td><strong>{x.title}</strong><small>{x.url}</small></td><td>{x.category}</td><td>{date(x.created_at)}</td><td><div className="admin-row-actions"><button onClick={()=>editResource(x)}>Editar</button><button className="danger" onClick={()=>deleteResource(x)}>Eliminar</button></div></td></tr>)}</tbody></table>{!filteredResources.length&&<p className="admin-empty">No hay recursos que coincidan.</p>}</div></section>}
      {tab==="editorial"&&<AdminEditorialManager items={editorial} onItemsChange={setEditorial} onMessage={setMessage}/>}
      {tab==="media"&&<EditorialMediaLibrary onMessage={setMessage}/>}
      {tab==="paths"&&<section className="admin-section"><div className="admin-section-head"><div><h2>Rutas de aprendizaje</h2><p>Diseña recorridos formativos con objetivos, descripción y estado editorial.</p></div><span>{paths.length} rutas</span></div><div className="admin-toolbar"><input className="admin-search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Buscar rutas…"/><button onClick={async()=>{const title=window.prompt("Nombre de la ruta");if(!title?.trim())return;const description=window.prompt("Descripción y propósito","")??"";const category=window.prompt("Categoría (gaming, movies, music, humor, tutorials, curiosities)","tutorials")||"tutorials";const {data,error}=await supabase.from("learning_paths").insert({title:title.trim(),description,category,status:"draft",created_by:(await supabase.auth.getUser()).data.user?.id}).select().single();if(error)setMessage(error.message);else setPaths(v=>[data,...v]);}}><Plus size={14}/> Nueva ruta</button></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Ruta</th><th>Categoría</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{paths.filter(x=>(x.title+" "+x.category).toLowerCase().includes(filter.toLowerCase())).map(x=><tr key={x.id}><td><strong>{x.title}</strong><small>{x.description}</small></td><td>{x.category}</td><td><select value={x.status} onChange={async ev=>{const status=ev.target.value;const {error}=await supabase.from("learning_paths").update({status,updated_at:new Date().toISOString()}).eq("id",x.id);if(error)setMessage(error.message);else setPaths(v=>v.map(y=>y.id===x.id?{...y,status}:y));}}><option value="draft">Borrador</option><option value="review">En revisión</option><option value="published">Publicado</option><option value="archived">Archivado</option></select></td><td><div className="admin-row-actions"><button onClick={async()=>{const title=window.prompt("Título",x.title);if(title===null)return;const description=window.prompt("Descripción",x.description||"");if(description===null)return;const {error}=await supabase.from("learning_paths").update({title:title.trim(),description,updated_at:new Date().toISOString()}).eq("id",x.id);if(error)setMessage(error.message);else setPaths(v=>v.map(y=>y.id===x.id?{...y,title:title.trim(),description}:y));}}>Editar</button><button className="danger" onClick={async()=>{if(!window.confirm("¿Eliminar ruta?"))return;const {error}=await supabase.from("learning_paths").delete().eq("id",x.id);if(error)setMessage(error.message);else setPaths(v=>v.filter(y=>y.id!==x.id));}}>Eliminar</button></div></td></tr>)}</tbody></table>{!paths.length&&<p className="admin-empty">Todavía no hay rutas creadas.</p>}</div></section>}
      {tab==="subscriptions"&&<section className="admin-section"><div className="admin-section-head"><div><h2>Membresías Premium</h2><p>Consulta el estado registrado por el backend de pagos. No se modifican cobros desde este panel.</p></div><span>{subscriptions.length} registros</span></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Usuario</th><th>Estado</th><th>Plan</th><th>Vigencia</th></tr></thead><tbody>{subscriptions.map(x=><tr key={x.user_id}><td>{users.find(u=>u.id===x.user_id)?.email||x.user_id}</td><td><span className={"admin-status "+x.status}>{x.status}</span></td><td>{x.currency} {Number(x.plan_amount||0).toFixed(2)}</td><td>{date(x.current_period_end)}</td></tr>)}</tbody></table>{!subscriptions.length&&<p className="admin-empty">Todavía no hay membresías registradas.</p>}</div></section>}
      {tab==="monetization"&&<MonetizationManager />}
      {tab==="activity"&&<section className="admin-section"><div className="admin-section-head"><div><h2>Registro de actividad</h2><p>Historial reciente de cambios de roles y moderación.</p></div><span>{activity.length} eventos</span></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Fecha</th><th>Responsable</th><th>Acción</th><th>Objetivo</th><th>Detalle</th></tr></thead><tbody>{activity.map(x=><tr key={x.id}><td>{date(x.created_at)}</td><td>{x.actor_email||"Sistema"}</td><td>{x.action}</td><td>{x.target_email||"—"}</td><td>{x.details||"—"}</td></tr>)}</tbody></table>{!activity.length&&<p className="admin-empty">El registro se llenará conforme se realicen acciones administrativas.</p>}</div></section>}
    </>}
    <div className="admin-role-guide"><div><strong>Administrador</strong><span>Control de usuarios, contenidos y configuración operativa.</span></div><div><strong>Editor</strong><span>Rol reservado para futuras herramientas editoriales.</span></div><div><strong>Miembro</strong><span>Explora, guarda favoritos y aporta recursos.</span></div><div><strong>Suspendido</strong><span>La aplicación cierra la sesión y se bloquean las operaciones de escritura protegidas.</span></div></div>
  </section>;
}

function App() {
  const [items, setItems] = useState(() => { const stored = readStorage("eh-items", []); const urls = new Set(stored.map((item) => item.url)); return [...stored, ...baseItems.filter((item) => !urls.has(item.url))]; });
  const [favorites, setFavorites] = useState(() => readStorage("eh-favorites", []));
  const [user, setUser] = useState(null);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const [openTopicFolder, setOpenTopicFolder] = useState("");
  const [selectedLearningNode, setSelectedLearningNode] = useState(null);
  const [contentView, setContentView] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const recognitionRef = React.useRef(null);
  const [type, setType] = useState("");
  const [showFavorites, setShowFavorites] = useState(false);
  const [modal, setModal] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ email: "", password: "" });
  const [authMessage, setAuthMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: "", url: "", category: "gaming", description: "" });
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [premiumBusy, setPremiumBusy] = useState(false);
  const [premiumMessage, setPremiumMessage] = useState("");
  const [subscription, setSubscription] = useState(null);
  const [profile, setProfile] = useState(null);
  const [publishedEditorial, setPublishedEditorial] = useState([]);
  const [editorialLoading, setEditorialLoading] = useState(false);
  const [adminView, setAdminView] = useState(false);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminMessage, setAdminMessage] = useState("");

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
    let active = true;
    setEditorialLoading(true);
    supabase.from("editorial_content").select("id,parent_id,content_type,title,slug,summary,body,sort_order,metadata")
      .eq("status", "published").order("sort_order", { ascending: true }).order("title", { ascending: true })
      .then(({ data, error }) => {
        if (!active) return;
        if (!error) setPublishedEditorial(data || []);
        setEditorialLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const current = data.session?.user ?? null;
      setUser(current);
      if (current) { loadCloudData(current); supabase.from("profiles").select("id,email,role,created_at").eq("id", current.id).maybeSingle().then(({data}) => setProfile(data || null)); }
      else setProfile(null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const current = session?.user ?? null;
      setUser(current);
      if (current) { loadCloudData(current); supabase.from("profiles").select("id,email,role,created_at").eq("id", current.id).maybeSingle().then(({data}) => setProfile(data || null)); }
      else { setProfile(null); setAdminView(false); setFavorites(readStorage("eh-favorites", [])); }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (profile?.role === "suspended" && user && supabase) {
      setAdminView(false);
      setAuthMessage("Esta cuenta está suspendida. Contacta con el equipo de administración.");
      supabase.auth.signOut();
    }
  }, [profile?.role, user?.id]);

  useEffect(() => {
    if (!supabase || !user) { setSubscription(null); return; }
    let active = true;
    supabase.from("subscriptions").select("status,current_period_end").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => { if (active) setSubscription(data || null); });
    return () => { active = false; };
  }, [user]);
  const loadAdminUsers = async () => {
    if (!supabase || profile?.role !== "admin") return;
    setAdminLoading(true); setAdminMessage("");
    const { data, error } = await supabase.from("profiles").select("id,email,role,created_at").order("created_at", { ascending: false });
    if (error) setAdminMessage("No se pudo cargar la lista: " + error.message);
    else setAdminUsers(data || []);
    setAdminLoading(false);
  };
  const changeUserRole = async (userId, role) => {
    if (!supabase || profile?.role !== "admin") return;
    setAdminMessage("");
    const { error } = await supabase.rpc("admin_set_user_role", { target_user_id: userId, new_role: role });
    if (error) setAdminMessage("No se pudo actualizar el permiso: " + error.message);
    else { setAdminUsers(current => current.map(item => item.id === userId ? {...item, role} : item)); setAdminMessage("Permisos actualizados."); }
  };
  useEffect(() => { if (adminView && profile?.role === "admin") loadAdminUsers(); }, [adminView, profile?.role]);
  const startPremiumCheckout = async () => {
    if (!user) { setPremiumMessage("Primero inicia sesión o crea tu cuenta en Entertainment Hub."); setPremiumOpen(false); setAuthOpen(true); return; }
    if (!supabase) { setPremiumMessage("La cuenta de usuarios todavía no está configurada."); return; }
    setPremiumBusy(true); setPremiumMessage("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Tu sesión expiró. Vuelve a iniciar sesión.");
      const response = await fetch("/api/mercadopago/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({})
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "No se pudo iniciar el pago.");
      if (!payload.init_point) throw new Error("Mercado Pago no devolvió el enlace de pago.");
      window.location.assign(payload.init_point);
    } catch (error) {
      setPremiumMessage(error.message || "No se pudo iniciar el pago.");
      setPremiumBusy(false);
    }
  };
  const persistLocalItems = (next) => { setItems(next); localStorage.setItem("eh-items", JSON.stringify(next)); };
  const toggleFavorite = async (id) => {
    if (profile?.role === "suspended") { window.alert("Tu cuenta está suspendida. No puedes modificar favoritos."); return; }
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
    const matchesCategory = category === "all" || item.category === category || (topic !== "all" && (item.topic === topic || item.parentTopic === topic || item.parentTopic === openTopicFolder));
    const matchesQuery = `${item.title} ${item.description} ${item.tag || ""} ${item.topic || ""} ${item.type || ""}`.toLowerCase().includes(query.toLowerCase());
    const matchesTopic = topic === "all" || item.topic === topic;
    return matchesCategory && matchesTopic && matchesQuery && (!type || item.type === type) && (!showFavorites || favorites.includes(item.id));
  }), [items, category, topic, query, type, showFavorites, favorites]);
  const types = [...new Set(items.map((item) => item.type))];
  const selectedCategory = categories.find((entry) => entry.id === category);
  const availableTopics = [...new Set(items.filter((item) => (category === "all" || item.category === category) && !item.parentTopic).map((item) => item.topic).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const currentSubtopics = topicFolders[openTopicFolder] || [];
  const activeLearningPath = learningPaths[(openTopicFolder ? openTopicFolder + " / " : "") + topic] || learningPaths[topic] || null;
  const activeLearningNode = activeLearningPath?.modules.flatMap((module) => module.topics).find((node) => node[0] === selectedLearningNode) || null;
  const editorialRoot = publishedEditorial.find(item => item.content_type === "topic" && item.title.trim().toLocaleLowerCase("es") === topic.trim().toLocaleLowerCase("es"));
  const editorialDescendants = useMemo(() => {
    if (!editorialRoot) return [];
    const result = [];
    const collect = parentId => {
      publishedEditorial.filter(item => item.parent_id === parentId).forEach(item => {
        result.push(item);
        collect(item.id);
      });
    };
    collect(editorialRoot.id);
    return result;
  }, [publishedEditorial, editorialRoot]);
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
    if (profile?.role === "suspended") { window.alert("Tu cuenta está suspendida y no puede publicar recursos."); return; }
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
    <header className={"topbar " + (contentView ? "topic-focus-topbar" : "")}>
      <a className="brand" href="#" aria-label="Entertainment Hub, inicio"><span className="brand-mark"><Sparkles size={19} /></span><span>entertainment<span className="brand-accent">hub</span></span></a>
      <nav className="main-nav" aria-label="Navegación principal"><a href="#aplicativos">Aplicativos</a><a href="#premium">Premium</a></nav>
      <div className="top-actions">
        <button className={`icon-button ${showFavorites ? "active" : ""}`} onClick={() => setShowFavorites(!showFavorites)} title="Ver favoritos"><Heart size={18}/><span>Favoritos</span></button>
        {profile?.role === "admin" && <button className={"icon-button " + (adminView ? "active" : "")} onClick={() => setAdminView(!adminView)} title="Administración"><LayoutDashboard size={17}/><span>Panel admin</span></button>}
        {user ? <button className="icon-button" onClick={() => { setAdminView(false); supabase.auth.signOut(); }} title={user.email}><LogOut size={17}/><span>Salir</span></button> : <button className="icon-button" onClick={() => setAuthOpen(true)}><LogIn size={17}/><span>Ingresar</span></button>}
        <button className="add-button" onClick={() => user ? setModal(true) : setAuthOpen(true)}><Plus size={17}/> Añadir recurso</button>
      </div>
    </header>
    <main>
      {adminView ? <AdminDashboard /> : <>
      {!contentView && <><FeatureExperience onExplore={(name) => { setCategory("all"); setTopic(name); document.querySelector(".discover")?.scrollIntoView({ behavior: "smooth" }); }} />
       <PublicAdSlot slotKey="home_top" premium={subscription?.status === "authorized"} />
      {publishedEditorial.some(item => item.content_type === "topic" && item.metadata?.featured) && <section className="featured-editorial-strip"><div className="section-heading"><div><span className="eyebrow muted">SELECCIÓN EDITORIAL</span><h2>Destacados</h2></div></div><div className="featured-editorial-grid">{publishedEditorial.filter(item => item.content_type === "topic" && item.metadata?.featured).slice(0,4).map(item=><button type="button" className="featured-editorial-card" key={item.id} onClick={()=>{setTopic(item.title);setContentView(true);}}>{item.metadata?.image_url ? <img src={item.metadata.image_url} alt={item.metadata.image_alt || item.title} loading="lazy"/> : <span className="featured-editorial-placeholder"><Sparkles size={22}/></span>}<span className="featured-editorial-copy"><strong>{item.title}</strong><small>{item.summary || "Explora esta selección editorial."}</small></span></button>)}</div></section>}
      <section className="intro-search"><div><span className="eyebrow muted">TU PUNTO DE ENCUENTRO DIGITAL</span><h2>¿Qué te gustaría descubrir?</h2></div><div className="search-wrap"><Search size={19}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Busca juegos, lore, tutoriales, arquitectura…" aria-label="Buscar recursos"/><kbd>⌘ K</kbd><button type="button" className={"voice-button " + (listening ? "recording" : "")} onClick={startVoiceSearch} title={listening ? "Detener búsqueda por voz" : "Buscar por voz"} aria-label="Buscar por voz">{listening ? <MicOff size={18}/> : <Mic size={18}/>}</button></div>{voiceMessage && <p className="voice-message" role="status">{voiceMessage}</p>}</section></>}
      <section className={"discover " + (contentView ? "content-open" : "")}>
        {!contentView && <div className="section-heading"><div><span className="eyebrow muted">EXPLORA A TU MANERA</span><h2>Descubre contenido</h2></div><span className="result-count">{visible.length} recursos</span></div> }
        {!contentView && <div className="discovery-layout">
          <aside className="discovery-sidebar" aria-label="Explorar categorías y temas">
            <div className="sidebar-heading"><span className="eyebrow muted">BIBLIOTECA</span><strong>Explorar temas</strong><small>Navega por categoría y profundiza por niveles.</small></div>
            <button className={`tree-all ${category==="all"?"active":""}`} onClick={()=>{setCategory("all");setTopic("all");setOpenTopicFolder("");setContentView(false);}}>Todo el contenido <span>{items.length}</span></button>
            <nav className="category-tree">
              {categories.filter(entry=>entry.id!=="all").map(entry=>{
                const Icon=entry.icon;
                const categoryTopics=[...new Set(items.filter(item=>item.category===entry.id && !item.parentTopic).map(item=>item.topic).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"es"));
                return <div className={`tree-category ${category===entry.id?"selected":""}`} key={entry.id}>
                  <button className="tree-category-trigger" onClick={()=>{setCategory(entry.id);setTopic("all");setOpenTopicFolder("");setType("");setContentView(false);}}>
                    <Icon size={16}/><span>{entry.label}</span><small>{categoryTopics.length}</small><span className="tree-chevron">{category===entry.id?"−":"+"}</span>
                  </button>
                  {category===entry.id && <div className="tree-topics">
                    {categoryTopics.map(name=><div className="tree-topic" key={name}>
                      <button className={`tree-topic-trigger ${openTopicFolder===name?"expanded":""} ${topic===name?"current":""}`} onClick={()=>{if(topicFolders[name]?.length){setOpenTopicFolder(openTopicFolder===name?"":name);setTopic(name===topic?"all":name);}else{setTopic(topic===name?"all":name);setOpenTopicFolder("");}}}>
                        <span className="tree-branch">{openTopicFolder===name?"▾":"›"}</span><span>{name}</span>{topicFolders[name]?.length>0&&<small>{topicFolders[name].length}</small>}
                      </button>
                      {openTopicFolder===name&&topicFolders[name]?.length>0&&<div className="tree-subtopics">
                        <button className={`tree-subtopic ${topic===name?"current":""}`} onClick={()=>{setTopic(name);setSelectedLearningNode(null);setContentView(true);}}>Ver todo: {name}</button>
                        {topicFolders[name].map(child=><button key={child.name} className={`tree-subtopic ${topic===child.name?"current":""}`} onClick={()=>{setTopic(child.name);setSelectedLearningNode(null);setContentView(true);}}><span>—</span>{child.name}</button>)}
                      </div>}
                    </div>)}
                  </div>}
                </div>;
              })}
            </nav>
          </aside>
          <div className="discovery-main">
            <div className="discovery-context"><div><span className="eyebrow muted">{category==="all"?"BIBLIOTECA COMPLETA":"CATEGORÍA SELECCIONADA"}</span><h3>{topic!=="all"?topic:(selectedCategory?.label||"Todo el contenido")}</h3><p>{topic!=="all"?"Contenido organizado para profundizar en este tema.":"Selecciona un tema en el panel lateral para explorar sus contenidos."}</p></div><span className="context-count">{visible.length} resultados</span></div>
            <div className="active-path">{category==="all"?"Todo":selectedCategory?.label}{openTopicFolder&&topic!=="all"?` / ${openTopicFolder} / ${topic}`:topic!=="all"?` / ${topic}`:""}</div>
            <section className="right-topic-browser" aria-label="Temas y subtemas de la categoría">
              <div className="right-topic-heading"><div><span className="eyebrow muted">{openTopicFolder?"SUBTEMAS":"TEMAS DISPONIBLES"}</span><h4>{openTopicFolder || selectedCategory?.label || "Explora por categoría"}</h4><p>{openTopicFolder?"Selecciona un subtema para ver sus recursos.":"También puedes elegir los temas desde este panel."}</p></div>{openTopicFolder&&<button className="right-topic-reset" onClick={()=>{setOpenTopicFolder("");setTopic("all");}}>Ver todos los temas</button>}</div>
              <div className="right-topic-list">
                {(openTopicFolder ? (topicFolders[openTopicFolder] || []).map(child=>({name:child.name,description:child.description,folder:false})) : [...new Set(items.filter(item=>(category==="all"||item.category===category)&&!item.parentTopic).map(item=>item.topic).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"es")).map(name=>({name,description:topicFolders[name]?.length?`${topicFolders[name].length} grupos de subtemas`:"Ver recursos de este tema",folder:!!topicFolders[name]?.length}))).map(entry=><button key={entry.name} className={`right-topic-item ${topic===entry.name?"selected":""}`} onClick={()=>{setTopic(entry.name);setSelectedLearningNode(null);if(entry.folder){setOpenTopicFolder(entry.name);setContentView(false);}else{setContentView(true);}}}><span className="right-topic-item-copy"><strong>{entry.name}</strong><small>{entry.description}</small></span><span className="right-topic-item-action">{entry.folder?"Explorar →": "Ver contenido →"}</span></button>)}
                {!openTopicFolder&&category==="all"&&<span className="right-topic-hint">Selecciona una categoría en el panel izquierdo para ver su organización completa.</span>}
              </div>
              {topic!=="all" && (()=>{const links=topicResources[(openTopicFolder ? openTopicFolder + " / " : "") + topic] || topicResources[topic] || [];return <div className="learning-resources"><div className="learning-resources-heading"><div><span className="eyebrow muted">RECURSOS PARA APRENDER</span><h4>Explora este subtema</h4><p>Fuentes, documentación y material audiovisual seleccionado.</p></div><span className="resource-link-count">{links.length} recursos</span></div>{links.length ? <div className="learning-resource-grid">{links.map((resource,index)=><a className="learning-resource" href={resource[2]} key={resource[0]+"-"+index} target="_blank" rel="noreferrer"><span className="learning-resource-type">{resource[3]}</span><strong>{resource[0]}</strong><small>{resource[1]}</small><span className="learning-resource-open">Abrir recurso ↗</span></a>)}</div> : <p className="learning-empty">Estamos preparando fuentes específicas para este tema.</p>}</div>;})()}
              {topic!=="all" && activeLearningPath && <section className="learning-journey" aria-label="Ruta de aprendizaje">
                <div className="journey-heading"><div><span className="eyebrow muted">RUTA DE INVESTIGACIÓN</span><h4>Profundiza en {topic}</h4><p>{activeLearningPath.intro}</p></div><span className="journey-level">3 niveles · {activeLearningPath.modules.reduce((sum,module)=>sum+module.topics.length,0)} conceptos</span></div>
                <div className="journey-goals"><strong>Al terminar podrás</strong>{activeLearningPath.goals.map(goal=><span key={goal}><i>✓</i>{goal}</span>)}</div>
                <div className="journey-workspace">
                  <nav className="journey-index" aria-label="Índice de contenidos">
                    <div className="journey-index-title">ÍNDICE DEL TEMA</div>
                    {activeLearningPath.modules.map((module,moduleIndex)=><div className="journey-module" key={module.title}><div className="journey-module-heading"><span>{String(moduleIndex+1).padStart(2,"0")}</span><div><strong>{module.title}</strong><small>{module.summary}</small></div></div>{module.topics.map((node,nodeIndex)=><button key={node[0]} className={"journey-node "+(selectedLearningNode===node[0]?"active":"")} onClick={()=>setSelectedLearningNode(node[0])}><span>{moduleIndex+1}.{nodeIndex+1}</span>{node[0]}</button>)}</div>)}
                  </nav>
                  <article className="journey-article">
                    {activeLearningNode ? <><span className="eyebrow muted">CONCEPTO EN PROFUNDIDAD</span><h5>{activeLearningNode[0]}</h5><p>{activeLearningNode[1]}</p><div className="journey-note"><strong>Para investigar</strong><p>Relaciona este concepto con los demás elementos del tema. Contrasta la explicación con la documentación técnica y los ejemplos de los recursos enlazados.</p></div><button className="journey-clear" onClick={()=>setSelectedLearningNode(null)}>Volver a la visión general del tema</button></> : <><span className="eyebrow muted">INTRODUCCIÓN</span><h5>Comprende el tema antes de profundizar</h5><p>{activeLearningPath.intro}</p><div className="journey-article-block"><strong>Objetivos de aprendizaje</strong><ul>{activeLearningPath.goals.map(goal=><li key={goal}>{goal}</li>)}</ul></div><div className="journey-article-block"><strong>Cómo recorrer esta ruta</strong><p>Avanza por los módulos del índice. Cada concepto abre una explicación breve y te permite construir una comprensión progresiva del tema.</p></div></>}
                  </article>
                </div>
              </section>}
            </section>
          </div>
        </div>}
        {contentView && <section className="topic-detail-view"><button className="topic-back-button" onClick={()=>{setContentView(false);setSelectedLearningNode(null);}}>← Regresar al listado</button><div className="topic-detail-header"><span className="eyebrow muted">BIBLIOTECA / {openTopicFolder || selectedCategory?.label || "TODO"} / {topic}</span><h3>{topic}</h3><p>{activeLearningPath?.intro || "Contenido organizado para profundizar en este tema."}</p></div>
          <PublicAdSlot slotKey="content_inline" premium={subscription?.status === "authorized"} />
           {editorialRoot && <section className="published-editorial"><div className="learning-resources-heading"><div><span className="eyebrow muted">CONTENIDO EDITORIAL</span><h4>{editorialRoot.title}</h4><p>{editorialRoot.summary || "Material publicado por el equipo editorial."}</p></div><span className="resource-link-count">{editorialDescendants.length} apartados</span></div>{editorialRoot.metadata?.image_url && <figure className="published-editorial-cover"><img src={editorialRoot.metadata.image_url} alt={editorialRoot.metadata.image_alt || editorialRoot.title} loading="lazy"/>{editorialRoot.metadata.image_caption && <figcaption>{editorialRoot.metadata.image_caption}</figcaption>}</figure>}{editorialRoot.metadata?.featured && <span className="published-editorial-featured">Contenido destacado</span>}{editorialRoot.body && renderEditorialBody(editorialRoot.body, "published-editorial-intro")}{editorialRoot.metadata?.gallery?.length > 0 && <div className="published-editorial-gallery">{editorialRoot.metadata.gallery.map((image,index)=><figure key={image.path || image.url}><img src={image.url} alt={image.caption || (editorialRoot.title + " " + (index + 1))} loading="lazy"/>{image.caption && <figcaption>{image.caption}</figcaption>}</figure>)}</div>}{editorialDescendants.length ? <div className="published-editorial-list">{editorialDescendants.map(item=><article className="published-editorial-item" key={item.id}><span className="learning-resource-type">{item.content_type === "concept" ? "Concepto" : item.content_type === "subtopic" ? "Subtema" : "Apartado"}</span><h5>{item.title}</h5>{item.summary && <p>{item.summary}</p>}{item.metadata?.featured && <span className="published-editorial-featured">Destacado</span>}{item.metadata?.image_url && <figure className="published-editorial-figure"><img src={item.metadata.image_url} alt={item.metadata.image_alt || item.title} loading="lazy"/>{item.metadata.image_caption && <figcaption>{item.metadata.image_caption}</figcaption>}</figure>}{item.body && renderEditorialBody(item.body)}{item.metadata?.gallery?.length > 0 && <div className="published-editorial-gallery">{item.metadata.gallery.map((image,index)=><figure key={image.path || image.url}><img src={image.url} alt={image.caption || (item.title + " " + (index + 1))} loading="lazy"/>{image.caption && <figcaption>{image.caption}</figcaption>}</figure>)}</div>}{item.metadata?.video_url && <div className="published-editorial-video">{/\.(mp4|webm|mov)(\?.*)?$/i.test(item.metadata.video_url) ? <video controls preload="metadata" playsInline src={item.metadata.video_url}>Tu navegador no admite video HTML5.</video> : <iframe src={item.metadata.video_url.includes("youtube.com/watch?v=") ? item.metadata.video_url.replace("youtube.com/watch?v=","youtube.com/embed/").split("&")[0] : item.metadata.video_url.includes("youtu.be/") ? "https://www.youtube.com/embed/"+item.metadata.video_url.split("youtu.be/")[1].split(/[?&]/)[0] : item.metadata.video_url.includes("vimeo.com/") ? "https://player.vimeo.com/video/"+item.metadata.video_url.split("vimeo.com/")[1].split(/[?&]/)[0] : item.metadata.video_url} title={"Video: "+item.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}</div>}</article>)}</div> : <p className="learning-empty">El equipo editorial está completando los apartados de este tema.</p>}</section>}
          {editorialLoading && <p className="learning-empty">Consultando contenido editorial…</p>}
          {activeLearningPath ? <div className="topic-detail-content"><aside className="topic-detail-index"><strong>ÍNDICE DEL CONTENIDO</strong>{activeLearningPath.modules.map((module,index)=><div className="topic-detail-module" key={module.title}><strong>{index+1}. {module.title}</strong><p>{module.summary}</p>{module.topics.map((node,nodeIndex)=><button key={node[0]} className={"topic-detail-link " + (selectedLearningNode===node[0]?"active":"")} onClick={()=>setSelectedLearningNode(node[0])}>{nodeIndex+1}. {node[0]} →</button>)}</div>)}</aside><article className="topic-detail-article">{activeLearningNode ? <><span className="eyebrow muted">CONTENIDO</span><h4>{activeLearningNode[0]}</h4><p>{activeLearningNode[1]}</p>{(activeLearningNode[2] || []).map((paragraph,index)=><p key={index}>{paragraph}</p>)}<button className="topic-back-button" onClick={()=>setSelectedLearningNode(null)}>← Volver a la introducción</button></> : <><span className="eyebrow muted">INTRODUCCIÓN</span><h4>Acerca de {topic}</h4><p>{activeLearningPath.intro}</p><h5>Objetivos de aprendizaje</h5><ul>{activeLearningPath.goals.map(goal=><li key={goal}>{goal}</li>)}</ul><p>Selecciona un apartado del índice para abrir su contenido.</p></>}</article></div> : <div className="topic-detail-empty"><h4>Contenido en preparación</h4><p>Estamos organizando la información de este subtema.</p></div>}
          <div className="topic-detail-resources"><span className="eyebrow muted">FUENTES Y RECURSOS</span><h4>Material para continuar explorando</h4>{(topicResources[(openTopicFolder ? openTopicFolder + " / " : "") + topic] || topicResources[topic] || []).length ? <div className="learning-resource-grid">{(topicResources[(openTopicFolder ? openTopicFolder + " / " : "") + topic] || topicResources[topic] || []).map((resource,index)=><a className="learning-resource" href={resource[2]} key={resource[0]+"-"+index} target="_blank" rel="noreferrer"><span className="learning-resource-type">{resource[3]}</span><strong>{resource[0]}</strong><small>{resource[1]}</small><span className="learning-resource-open">Abrir recurso ↗</span></a>)}</div> : <p className="learning-empty">Las fuentes específicas para este subtema se incorporarán progresivamente.</p>}</div>
        </section>}
        {!contentView && <><div className="filters"><span>Filtrar por tipo</span><select value={type} onChange={(e)=>setType(e.target.value)} aria-label="Filtrar por tipo"><option value="">Tipo de recurso</option>{types.map((t)=><option key={t} value={t}>{t}</option>)}</select>{showFavorites&&<button className="clear-filter" onClick={()=>setShowFavorites(false)}>Quitar filtro de favoritos <X size={14}/></button>}</div>
        {type && (visible.length ? <div className="resource-grid">{visible.map((item)=>{const categoryInfo=categories.find((entry)=>entry.id===item.category);return <article className="resource-card" key={item.id}>
          <div className="resource-image" style={{ backgroundImage: 'linear-gradient(0deg, rgba(9,12,18,.78), rgba(9,12,18,.02)), url("' + (item.image || topicVisuals[item.topic] || categoryVisuals[item.category]?.image || categoryVisuals.all.image) + '")' }}><span className="image-category">{item.topic || categoryInfo?.label || "Descubre"}</span><span className="image-open"><ExternalLink size={15}/></span></div><div className="card-meta"><span>{categoryInfo?.label||"Recurso"}</span><span className="dot">·</span><span>{item.type}</span></div><h3>{item.title}</h3><p>{item.description}</p>
          <div className="card-footer"><span className="tag">{item.tag||"Comunidad"}</span><div className="card-actions"><button className={`favorite ${favorites.includes(item.id)?"favorited":""}`} onClick={()=>toggleFavorite(item.id)} aria-label="Favorito"><Heart size={17} fill={favorites.includes(item.id)?"currentColor":"none"}/></button><a className="visit" href={item.url} target="_blank" rel="noreferrer">{item.format === "video" ? "Ver videos" : "Visitar"} <ExternalLink size={14}/></a>{user&&item.created_by===user.id&&<button className="delete" onClick={()=>removeItem(item)} aria-label="Eliminar recurso"><X size={15}/></button>}</div></div>
        </article>;})}</div> : <div className="empty"><Search size={26}/><h3>No encontramos resultados</h3><p>Prueba con otra búsqueda o cambia los filtros.</p><button onClick={()=>{setQuery("");setCategory("all");setTopic("all");setType("");setShowFavorites(false);}}>Limpiar filtros</button></div>)}
        </>}
      </section>
    
      {!contentView && <PublicAdSlot slotKey="content_bottom" premium={subscription?.status === "authorized"} />}
       {!contentView && <section className="app-library" id="aplicativos">
        <div className="section-heading"><div><span className="eyebrow muted">HERRAMIENTAS SELECCIONADAS</span><h2>Aplicativos y juegos</h2><p className="section-subtitle">Descargas desde sus páginas oficiales. Evitamos instaladores de terceros y enlaces no verificados.</p></div><span className="result-count">{appLibrary.length} recursos</span></div>
        <div className="app-grid">{appLibrary.map((app) => <article className="app-card" key={app.name}><div className="app-card-top"><span className="app-kind"><Wrench size={14}/>{app.kind}</span><span className="official-mark"><ShieldCheck size={13}/>Sitio oficial</span></div><h3>{app.name}</h3><p>{app.description}</p><div className="app-card-bottom"><span>{app.platform}</span><a href={app.url} target="_blank" rel="noopener noreferrer">Descargar <Download size={14}/></a></div></article>)}</div>
      </section>}
      {!contentView && <section className="premium-section" id="premium">
        <div className="premium-intro"><span className="premium-kicker"><Crown size={15}/> ENTERTAINMENT HUB PLUS</span><h2>Descubrimientos que <span>valen la pena.</span></h2><p>Una selección pequeña de contenido editorial y colecciones especiales. El catálogo gratuito seguirá siendo amplio y abierto.</p><div className="premium-price"><strong>S/ 9.90</strong><span>/ mes · cancela cuando quieras</span></div><button className="premium-cta" onClick={() => setPremiumOpen(true)}>{subscription?.status === "authorized" ? "Ya tienes Premium" : "Conocer Premium"} <ArrowUpRight size={17}/></button><small>Precio propuesto. La suscripción y los cobros aún no están habilitados.</small></div>
        <div className="premium-grid">{premiumPicks.map((pick) => <button className="premium-card" key={pick.title} onClick={() => setPremiumOpen(true)}><span className="premium-card-top"><span>{pick.category}</span><Lock size={15}/></span><h3>{pick.title}</h3><p>{pick.description}</p><span className="premium-locked">Contenido Premium <Crown size={13}/></span></button>)}</div>
      </section>}
      </>}
</main>
    {!contentView && <footer><a className="brand small" href="#"><span className="brand-mark"><Sparkles size={15}/></span> entertainment<span className="brand-accent">hub</span></a><span>Descubre. Explora. Disfruta.</span><span>{isSupabaseConfigured ? "Sincronización con Supabase habilitada" : "Modo local: configura Supabase para sincronizar"}</span></footer>}
    {premiumOpen&&<div className="modal-backdrop" onMouseDown={(e)=>{if(e.target===e.currentTarget)setPremiumOpen(false);}}><div className="modal premium-modal">
      <div className="modal-head"><div><span className="eyebrow muted"><Crown size={13}/> ENTERTAINMENT HUB PLUS</span><h2>Un extra para quienes exploran más</h2></div><button type="button" className="icon-button" onClick={()=>setPremiumOpen(false)}><X/></button></div>
      <div className="premium-modal-price"><strong>S/ 9.90</strong><span>por mes</span></div><p>Incluye las seis colecciones Premium, nuevas selecciones editoriales cada mes y guías prácticas. El contenido gratuito seguirá disponible para todos.</p>
      <ul><li>Curaduría mensual de herramientas y recursos</li><li>Selecciones de juegos indie y cine de culto</li><li>Laboratorio creativo y rutas de aprendizaje</li><li>Archivo de hallazgos actualizado</li></ul>
      <div className="premium-notice">La pasarela de pago todavía no está conectada. Esta vista presenta el plan propuesto; no se realizará ningún cobro.</div>
      <button className="add-button full" type="button" onClick={()=>setPremiumOpen(false)}>Entendido</button>
    </div></div>}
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
