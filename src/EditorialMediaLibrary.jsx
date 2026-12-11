import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import { Search, RefreshCw, Copy, Trash2, Image, Video, ExternalLink } from "lucide-react";

const formatSize = bytes => {
  if (!Number.isFinite(bytes)) return "—";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};

export default function EditorialMediaLibrary({ onMessage }) {
  const [files, setFiles] = useState([]);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  const load = async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase.storage.from("editorial-media").list("", {
      limit: 200, offset: 0, sortBy: { column: "created_at", order: "desc" }
    });
    if (error) onMessage("No se pudo consultar la biblioteca: " + error.message);
    else setFiles((data || []).filter(file => file.name && file.id).map(file => {
      const { data: urlData } = supabase.storage.from("editorial-media").getPublicUrl(file.name);
      return { ...file, path: file.name, publicUrl: urlData.publicUrl };
    }));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => files.filter(file => {
    const isImage = (file.metadata?.mimetype || "").startsWith("image/");
    const isVideo = (file.metadata?.mimetype || "").startsWith("video/");
    const matchesKind = kind === "all" || (kind === "image" && isImage) || (kind === "video" && isVideo);
    return matchesKind && file.name.toLowerCase().includes(query.toLowerCase());
  }), [files, query, kind]);

  const remove = async file => {
    if (!window.confirm('¿Eliminar "' + file.name + '" permanentemente de Storage? Si está usado en un artículo, dejará de visualizarse.')) return;
    setBusy(file.name);
    const { error } = await supabase.storage.from("editorial-media").remove([file.name]);
    if (error) onMessage("No se pudo eliminar el archivo: " + error.message);
    else { setFiles(current => current.filter(item => item.name !== file.name)); onMessage("Archivo eliminado de Storage."); }
    setBusy("");
  };

  const copyUrl = async file => {
    try { await navigator.clipboard.writeText(file.publicUrl); onMessage("URL pública copiada."); }
    catch { onMessage("No se pudo copiar automáticamente. Abre el archivo para copiar su URL."); }
  };

  const totalBytes = files.reduce((sum, file) => sum + Number(file.metadata?.size || 0), 0);

  return <section className="admin-section">
    <div className="admin-section-head">
      <div><h2>Biblioteca multimedia</h2><p>Archivos almacenados en el bucket editorial-media de Supabase.</p></div>
      <button onClick={load} disabled={loading}><RefreshCw size={14}/> Actualizar</button>
    </div>
    <div className="admin-stat-grid">
      <article className="admin-stat"><span>Archivos listados</span><strong>{files.length}</strong><small>Máximo 200 en esta vista</small></article>
      <article className="admin-stat"><span>Tamaño listado</span><strong>{formatSize(totalBytes)}</strong><small>Suma de metadatos disponibles</small></article>
      <article className="admin-stat"><span>Imágenes</span><strong>{files.filter(f => (f.metadata?.mimetype || "").startsWith("image/")).length}</strong><small>Archivos gráficos</small></article>
      <article className="admin-stat"><span>Videos</span><strong>{files.filter(f => (f.metadata?.mimetype || "").startsWith("video/")).length}</strong><small>Archivos audiovisuales</small></article>
    </div>
    <div className="admin-toolbar">
      <label className="admin-search-wrap"><Search size={15}/><input className="admin-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar por nombre de archivo…"/></label>
      <select value={kind} onChange={e => setKind(e.target.value)}><option value="all">Todos los formatos</option><option value="image">Imágenes</option><option value="video">Videos</option></select>
    </div>
    {loading ? <p className="admin-empty">Consultando archivos…</p> : <div className="admin-table-wrap">
      <table className="admin-table"><thead><tr><th>Archivo</th><th>Tipo</th><th>Tamaño</th><th>Última modificación</th><th>Acciones</th></tr></thead>
        <tbody>{filtered.map(file => {
          const mime = file.metadata?.mimetype || "Archivo";
          const image = mime.startsWith("image/");
          const video = mime.startsWith("video/");
          return <tr key={file.id}><td><div className="media-library-file">{image ? <img src={file.publicUrl} alt="" loading="lazy"/> : <span className="media-library-icon">{video ? <Video size={18}/> : <Image size={18}/>}</span>}<strong>{file.name}</strong></div></td><td>{mime}</td><td>{formatSize(Number(file.metadata?.size))}</td><td>{file.updated_at ? new Date(file.updated_at).toLocaleDateString("es-PE") : "—"}</td><td><div className="admin-row-actions"><button onClick={() => copyUrl(file)}><Copy size={13}/> Copiar URL</button><button onClick={() => window.open(file.publicUrl, "_blank", "noopener,noreferrer")}><ExternalLink size={13}/> Ver</button><button className="danger" disabled={busy === file.name} onClick={() => remove(file)}><Trash2 size={13}/> Eliminar</button></div></td></tr>;
        })}</tbody>
      </table>
      {!filtered.length && <p className="admin-empty">{files.length ? "No hay archivos que coincidan con el filtro." : "Todavía no hay archivos en el bucket editorial-media."}</p>}
    </div>}
    <p className="admin-note">La eliminación es permanente y afecta cualquier artículo que utilice ese archivo. Antes de borrar, comprueba que no esté asociado a una portada, galería o video publicado.</p>
  </section>;
}
