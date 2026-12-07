import { useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import { Plus, Pencil, Trash2, X, Save, Search, Filter } from "lucide-react";

const TYPES = [
  { value: "category", label: "Categoría", parent: null },
  { value: "topic", label: "Tema", parent: "category" },
  { value: "subtopic", label: "Subtema", parent: "topic" },
  { value: "concept", label: "Concepto", parent: "subtopic" }
];
const STATUSES = [
  { value: "draft", label: "Borrador" },
  { value: "review", label: "En revisión" },
  { value: "published", label: "Publicado" },
  { value: "archived", label: "Archivado" }
];
const EMPTY = {
  content_type: "category", title: "", slug: "", summary: "", body: "",
  parent_id: "", status: "draft", sort_order: 0, metadata: {}
};
const slugify = value => value.toLowerCase().normalize("NFD")
  .replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function AdminEditorialManager({ items = [], onItemsChange, onMessage }) {
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [saving, setSaving] = useState(false);

  const type = TYPES.find(x => x.value === form.content_type) || TYPES[0];
  const parentOptions = useMemo(
    () => items.filter(x => x.content_type === type.parent && x.id !== editingId)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0) || a.title.localeCompare(b.title, "es")),
    [items, type.parent, editingId]
  );
  const filtered = useMemo(() => items.filter(item => {
    const matchesQuery = [item.title, item.slug, item.summary, item.content_type, item.status]
      .filter(Boolean).join(" ").toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (typeFilter === "all" || item.content_type === typeFilter)
      && (statusFilter === "all" || item.status === statusFilter);
  }).sort((a, b) => {
    const level = TYPES.findIndex(x => x.value === a.content_type) - TYPES.findIndex(x => x.value === b.content_type);
    return level || (a.sort_order || 0) - (b.sort_order || 0) || a.title.localeCompare(b.title, "es");
  }), [items, query, typeFilter, statusFilter]);

  const label = value => TYPES.find(x => x.value === value)?.label || value;
  const parentName = item => items.find(x => x.id === item.parent_id)?.title || "Superior no disponible";
  const startNew = () => { setEditingId(null); setForm({ ...EMPTY }); setOpen(true); };
  const startEdit = item => {
    setEditingId(item.id);
    setForm({ ...EMPTY, ...item, parent_id: item.parent_id || "", metadata: item.metadata || {} });
    setOpen(true);
  };
  const changeType = value => setForm(current => ({
    ...current, content_type: value, parent_id: "", sort_order: current.sort_order
  }));
  const closeForm = () => { setOpen(false); setEditingId(null); setForm({ ...EMPTY }); };

  const save = async event => {
    event.preventDefault();
    if (!supabase) return onMessage("Supabase no está configurado.");
    if (!form.title.trim()) return onMessage("El título es obligatorio.");
    if (type.parent && !form.parent_id) return onMessage("Selecciona el elemento superior.");
    if (type.parent && !parentOptions.some(x => x.id === form.parent_id))
      return onMessage("El elemento superior no corresponde al nivel seleccionado.");
    if (!type.parent && form.parent_id) return onMessage("Las categorías no deben tener elemento superior.");

    const payload = {
      content_type: form.content_type,
      title: form.title.trim(),
      slug: (form.slug || slugify(form.title)).trim(),
      summary: (form.summary || "").trim(),
      body: (form.body || "").trim(),
      parent_id: form.parent_id || null,
      status: form.status,
      sort_order: Number.isFinite(Number(form.sort_order)) ? Number(form.sort_order) : 0,
      metadata: form.metadata || {}
    };
    setSaving(true);
    const result = editingId
      ? await supabase.from("editorial_content").update(payload).eq("id", editingId).select().single()
      : await supabase.from("editorial_content").insert({
          ...payload, created_by: (await supabase.auth.getUser()).data.user?.id
        }).select().single();
    setSaving(false);
    if (result.error) return onMessage("No se pudo guardar el contenido: " + result.error.message);
    onItemsChange(current => editingId
      ? current.map(x => x.id === editingId ? result.data : x)
      : [...current, result.data]);
    onMessage(editingId ? "Contenido actualizado." : "Contenido creado como borrador.");
    closeForm();
  };

  const remove = async item => {
    const descendants = items.filter(x => {
      let parent = x.parent_id;
      while (parent) {
        if (parent === item.id) return true;
        parent = items.find(y => y.id === parent)?.parent_id;
      }
      return false;
    });
    const detail = descendants.length
      ? " También se eliminarán " + descendants.length + " elemento(s) dependiente(s)."
      : "";
    if (!window.confirm('¿Eliminar "' + item.title + '"?' + detail)) return;
    const { error } = await supabase.from("editorial_content").delete().eq("id", item.id);
    if (error) return onMessage("No se pudo eliminar: " + error.message);
    const removed = new Set([item.id, ...descendants.map(x => x.id)]);
    onItemsChange(current => current.filter(x => !removed.has(x.id)));
    onMessage("Contenido y dependencias eliminados.");
  };

  const updateStatus = async (item, status) => {
    const { error } = await supabase.from("editorial_content").update({ status }).eq("id", item.id);
    if (error) return onMessage("No se pudo cambiar el estado: " + error.message);
    onItemsChange(current => current.map(x => x.id === item.id ? { ...x, status } : x));
    onMessage("Estado editorial actualizado.");
  };

  return <section className="admin-section">
    <div className="admin-section-head">
      <div><h2>Gestor editorial</h2><p>Administra la estructura de categorías, temas, subtemas y conceptos.</p></div>
      <span>{items.length} registros</span>
    </div>
    <div className="admin-toolbar editorial-toolbar">
      <label className="admin-search-wrap"><Search size={15}/><input className="admin-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar por título, resumen o slug…"/></label>
      <label className="editorial-filter"><Filter size={14}/><select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}><option value="all">Todos los niveles</option>{TYPES.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
      <select aria-label="Filtrar por estado" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="all">Todos los estados</option>{STATUSES.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}</select>
      <button onClick={startNew}><Plus size={14}/> Nuevo contenido</button>
    </div>

    {open && <form className="admin-editor-form" onSubmit={save}>
      <div className="admin-section-head">
        <div><h3>{editingId ? "Editar contenido" : "Crear contenido"}</h3><p>La jerarquía es categoría → tema → subtema → concepto.</p></div>
        <button type="button" className="admin-icon-action" onClick={closeForm} aria-label="Cerrar"><X size={16}/></button>
      </div>
      <div className="admin-form-grid">
        <label>Tipo de contenido<select value={form.content_type} onChange={e => changeType(e.target.value)}>{TYPES.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
        <label>Título<input value={form.title} onChange={e => setForm(v => ({ ...v, title: e.target.value }))} required maxLength={180}/></label>
        <label>Slug<input value={form.slug} onChange={e => setForm(v => ({ ...v, slug: e.target.value }))} placeholder={slugify(form.title)}/></label>
        {type.parent && <label>Elemento superior<select value={form.parent_id} onChange={e => setForm(v => ({ ...v, parent_id: e.target.value }))} required><option value="">Seleccionar {label(type.parent).toLowerCase()}…</option>{parentOptions.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
        <label>Estado<select value={form.status} onChange={e => setForm(v => ({ ...v, status: e.target.value }))}>{STATUSES.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
        <label>Orden de visualización<input type="number" value={form.sort_order} onChange={e => setForm(v => ({ ...v, sort_order: e.target.value }))}/></label>
        <label className="wide">Resumen<input value={form.summary} onChange={e => setForm(v => ({ ...v, summary: e.target.value }))} maxLength={500}/></label>
        <label className="wide">Desarrollo<textarea rows="7" value={form.body} onChange={e => setForm(v => ({ ...v, body: e.target.value }))}/></label>
      </div>
      <div className="admin-form-actions"><button type="button" className="secondary" onClick={closeForm}>Cancelar</button><button type="submit" disabled={saving}><Save size={14}/>{saving ? "Guardando…" : "Guardar contenido"}</button></div>
    </form>}

    <div className="admin-table-wrap">
      <table className="admin-table"><thead><tr><th>Contenido</th><th>Nivel</th><th>Elemento superior</th><th>Orden</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody>{filtered.map(item => <tr key={item.id}>
          <td><strong>{item.title}</strong><small>{item.slug || item.summary || "Sin descripción"}</small></td>
          <td>{label(item.content_type)}</td><td>{item.parent_id ? parentName(item) : "—"}</td><td>{item.sort_order ?? 0}</td>
          <td><select value={item.status} onChange={e => updateStatus(item, e.target.value)}>{STATUSES.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}</select></td>
          <td><div className="admin-row-actions"><button onClick={() => startEdit(item)}><Pencil size={13}/> Editar</button><button className="danger" onClick={() => remove(item)}><Trash2 size={13}/> Eliminar</button></div></td>
        </tr>)}</tbody>
      </table>
      {!filtered.length && <p className="admin-empty">No hay contenido que coincida con los filtros.</p>}
    </div>
    <p className="admin-note">Los elementos publicados pueden mostrarse en la plataforma. Los borradores y contenidos en revisión permanecen en el entorno de gestión.</p>
  </section>;
}
