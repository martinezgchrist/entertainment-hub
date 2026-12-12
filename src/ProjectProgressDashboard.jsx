import React, { useMemo, useState } from "react";
import { Activity, BookOpen, CheckCircle2, CircleAlert, Clapperboard, Film, FolderOpen, Image as ImageIcon, ListTodo, Search, ShieldCheck, Users, Video } from "lucide-react";

const statusLabel = { draft: "Borrador", review: "En revisión", published: "Publicado", archived: "Archivado", todo: "Pendiente", in_progress: "En curso", blocked: "Bloqueada", done: "Completada" };
const mediaOf = (item) => {
  const m = item?.metadata || {};
  const urls = [m.image_url, m.video_url, ...(Array.isArray(m.gallery) ? m.gallery.map(x => typeof x === "string" ? x : x?.url) : [])].filter(Boolean);
  return urls;
};

export default function ProjectProgressDashboard({ editorial = [], tasks = [], users = [], resources = [], paths = [], subscriptions = [], onNavigate = () => {} }) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all");
  const published = editorial.filter(x => x.status === "published");
  const drafts = editorial.filter(x => x.status === "draft");
  const review = editorial.filter(x => x.status === "review");
  const completedTasks = tasks.filter(x => x.status === "done");
  const activeTasks = tasks.filter(x => x.status === "in_progress");
  const blockedTasks = tasks.filter(x => x.status === "blocked");
  const progress = tasks.length ? Math.round(completedTasks.length / tasks.length * 100) : 0;
  const media = editorial.flatMap(item => mediaOf(item).map(url => ({ url, title: item.title, type: /\\.(mp4|webm|mov)(\\?|$)/i.test(url) ? "video" : "image" })));
  const sections = [
    { id: "editorial", title: "CMS editorial", detail: "Temas, subtemas, conceptos y estados de publicación.", count: editorial.length, done: published.length, action: "Contenido", icon: BookOpen, tab: "editorial" },
    { id: "media", title: "Contenido audiovisual", detail: "Portadas, galerías, videos y biblioteca de archivos.", count: media.length, done: media.length, action: "Biblioteca multimedia", icon: Film, tab: "media" },
    { id: "resources", title: "Biblioteca de recursos", detail: "Enlaces, herramientas y recursos de la comunidad.", count: resources.length, done: resources.length, action: "Biblioteca", icon: FolderOpen, tab: "resources" },
    { id: "paths", title: "Rutas de aprendizaje", detail: "Recorridos temáticos y contenidos formativos.", count: paths.length, done: paths.filter(x => x.status === "published").length, action: "Rutas", icon: Clapperboard, tab: "paths" },
    { id: "users", title: "Comunidad y accesos", detail: "Perfiles, roles y administración de usuarios.", count: users.length, done: users.filter(x => x.role && x.role !== "suspended").length, action: "Usuarios y roles", icon: Users, tab: "users" },
    { id: "tasks", title: "Tareas del proyecto", detail: "Trabajo planificado, en curso, bloqueado y completado.", count: tasks.length, done: completedTasks.length, action: "Seguimiento", icon: ListTodo, tab: "tasks" }
  ];
  const filteredSections = sections.filter(s => (s.title + " " + s.detail).toLowerCase().includes(query.toLowerCase()) && (scope === "all" || (scope === "pending" ? s.done < s.count : s.count > 0)));
  const recent = [...editorial].sort((a,b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0)).slice(0,5);
  const totalContent = editorial.length + resources.length + paths.length;
  const editorialRate = editorial.length ? Math.round(published.length / editorial.length * 100) : 0;
  return <div className="progress-dashboard">
    <header className="progress-welcome"><div><span className="eyebrow muted">PROJECT CONTROL CENTER</span><h2>Dashboard de avance</h2><p>Visión general del contenido, multimedia, comunidad y operación de Entertainment Hub. Los indicadores se calculan con los registros disponibles en Supabase.</p></div><div className="progress-live"><i/> Datos del proyecto</div></header>
    <div className="progress-kpis">
      <article><span>Contenido total</span><strong>{totalContent}</strong><small>Editorial, recursos y rutas</small></article>
      <article><span>Publicaciones activas</span><strong>{published.length}</strong><small>{editorialRate}% del CMS editorial</small></article>
      <article><span>Tareas completadas</span><strong>{completedTasks.length}<em> / {tasks.length}</em></strong><small>{progress}% del seguimiento registrado</small></article>
      <article><span>Archivos multimedia</span><strong>{media.length}</strong><small><ImageIcon size={13}/> Imágenes y videos referenciados</small></article>
    </div>
    <div className="progress-main-grid">
      <section className="progress-panel progress-task-panel"><div className="progress-panel-head"><div><h3>Avance operativo</h3><p>Estado de las tareas creadas en el módulo Seguimiento.</p></div><strong>{progress}%</strong></div><div className="progress-track"><span style={{width: progress + "%"}}/></div><div className="progress-task-stats"><span><i className="done"/> {completedTasks.length} completadas</span><span><i className="doing"/> {activeTasks.length} en curso</span><span><i className="blocked"/> {blockedTasks.length} bloqueadas</span><span><i className="todo"/> {tasks.filter(x=>!["done","in_progress","blocked"].includes(x.status)).length} pendientes</span></div></section>
      <section className="progress-panel"><div className="progress-panel-head"><div><h3>Estado editorial</h3><p>Distribución de los contenidos.</p></div><BookOpen size={18}/></div><div className="progress-editorial-bars">{[["Publicados",published.length,"published"],["En revisión",review.length,"review"],["Borradores",drafts.length,"draft"],["Archivados",editorial.filter(x=>x.status==="archived").length,"archived"]].map(([label,value,key])=><div key={key}><span>{label}</span><strong>{value}</strong><i><b className={key} style={{width:(editorial.length?value/editorial.length*100:0)+"%"}}/></i></div>)}</div></section>
    </div>
    <section className="progress-panel progress-modules"><div className="progress-panel-head"><div><h3>Estado por módulo</h3><p>Selecciona un módulo para abrir su espacio de administración.</p></div><span>{sections.length} módulos</span></div><div className="progress-filter"><label><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar módulo o función…"/></label><div><button className={scope==="all"?"selected":""} onClick={()=>setScope("all")}>Todos</button><button className={scope==="pending"?"selected":""} onClick={()=>setScope("pending")}>Con pendientes</button><button className={scope==="active"?"selected":""} onClick={()=>setScope("active")}>Con datos</button></div></div><div className="progress-module-grid">{filteredSections.map(s=>{const Icon=s.icon;const pct=s.count?Math.round(s.done/s.count*100):0;return <button className="progress-module-card" key={s.id} onClick={()=>onNavigate(s.tab)}><div className="progress-module-top"><span><Icon size={17}/></span><small>{s.count} registros</small></div><strong>{s.title}</strong><p>{s.detail}</p><div className="progress-module-meter"><i><b style={{width:pct+"%"}}/></i><small>{s.count ? pct+"% referencia" : "Sin registros"}</small></div><footer>Abrir módulo <span>↗</span></footer></button>})}</div>{!filteredSections.length&&<p className="admin-empty">No hay módulos que coincidan con el filtro.</p>}</section>
    <div className="progress-bottom-grid">
      <section className="progress-panel"><div className="progress-panel-head"><div><h3>Vista previa multimedia</h3><p>Material visual vinculado a contenidos editoriales.</p></div><button onClick={()=>onNavigate("media")}>Abrir biblioteca</button></div><div className="progress-media-grid">{media.slice(0,6).map((item,index)=><a key={item.url+index} href={item.url} target="_blank" rel="noreferrer" className="progress-media-item">{item.type==="video"?<video src={item.url} muted preload="metadata"/>:<img src={item.url} alt={item.title} loading="lazy"/>}<span>{item.type==="video"?<Video size={13}/>:<ImageIcon size={13}/>} {item.title}</span></a>)}{!media.length&&<div className="progress-empty-media"><Film size={24}/><strong>Aún no hay medios vinculados</strong><span>Cuando el CMS tenga portadas, galerías o videos, aparecerán aquí.</span><button onClick={()=>onNavigate("editorial")}>Ir al CMS editorial</button></div>}</div></section>
      <section className="progress-panel"><div className="progress-panel-head"><div><h3>Actividad editorial reciente</h3><p>Últimos contenidos modificados.</p></div><button onClick={()=>onNavigate("editorial")}>Ver contenido</button></div><div className="progress-recent-list">{recent.map(item=><button key={item.id} onClick={()=>onNavigate("editorial")}><span className={"progress-status "+(item.status||"draft")}>{statusLabel[item.status]||item.status||"Sin estado"}</span><strong>{item.title}</strong><small>{item.updated_at||item.created_at?new Date(item.updated_at||item.created_at).toLocaleDateString("es-PE"):"Sin fecha"}</small></button>)}{!recent.length&&<p className="admin-empty">Todavía no hay contenidos editoriales registrados.</p>}</div></section>
    </div>
    <div className="progress-footnote"><ShieldCheck size={15}/> Las cifras reflejan datos consultados en esta sesión. Un módulo sin datos no se considera completado; pagos y anuncios dependen de sus configuraciones externas.</div>
  </div>;
}
