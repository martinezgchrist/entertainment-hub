import { useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import { Plus, Pencil, Trash2, X, Save, ChevronDown } from "lucide-react";

const TYPES = [
  { value: "category", label: "Categoría", parent: null },
  { value: "topic", label: "Tema", parent: "category" },
  { value: "subtopic", label: "Subtema", parent: "topic" },
  { value: "concept", label: "Concepto", parent: "subtopic" }
];
const EMPTY = { content_type: "category", title: "", slug: "", summary: "", body: "", parent_id: "", status: "draft", sort_order: 0 };

export default function AdminEditorialManager({ items, onItemsChange, onMessage }) {
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const type = TYPES.find(x => x.value === form.content_type) || TYPES[0];
  const parentOptions = useMemo(() => items.filter(x => x.content_type === type.parent && x.id !== editingId), [items, type.parent, editingId]);
  const filtered = items.filter(x => (x.title + " " + x.content_type + " " + x.status).toLowerCase().includes(query.toLowerCase()));
  const label = value => TYPES.find(x => x.value === value)?.label || value;
  const slugify = value => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const parentName = item => items.find(x => x.id === item.parent_id)?.title || "Elemento superior";
  const startNew = () => { setEditingId(null); setForm(EMPTY); setOpen(true); };
  const startEdit = item => { setEditingId(item.id); setForm({ ...EMPTY, ...item, parent_id: item.parent_id || "" }); setOpen(true); };
  const changeType = value => setForm(v => ({ ...v, content_type: value, parent_id: value === "category" ? "" : "" }));
  const save = async event => {
    event.preventDefault();
    if (!form.title.trim()) return onMessage("El título es obligatorio.");
    if (type.parent && !form.parent_id) return onMessage("Selecciona el elemento superior para mantener la jerarquía.");
    if (type.parent && !parentOptions.some(x => x.id === form.parent_id)) return onMessage("El elemento superior seleccionado no corresponde al nivel requerido.");
    setSaving(true);
    const payload = {
      content_type: form.content_type, title: form.title.trim(),
      slug: form.slug.trim() || slugify(form.title), summary: form.summary.trim(),
      body: form.body.trim(), parent_id: form.parent_id || null,
      status: form.status, sort_order: Number(form.sort_order) || 0
    };
    const result = editingId
      ? await supabase.from("editorial_content").update(payload).eq("id", editingId).select().single()
      : await supabase.from("editorial_content").insert({ ...payload, created_by: (await supabase.auth.getUser()).data.user?.id }).select().single();
    setSaving(false);
    if (result.error) return onMessage("No se pudo guardar el contenido: " + result.error.message);
    onItemsChange(current => editingId ? current.map(x => x.id === editingId ? result.data : x) : [result.data, ...current]);
    onMessage(editingId ? "Contenido actualizado." : "Contenido creado como borrador.");
    setOpen(false); setEditingId(null); setForm(EMPTY);
  };
  const remove = async item => {
    if (!window.confirm("¿Eliminar " + item.title + "? Los elementos dependientes también se eliminarán.")) return;
    const { error } = await supabase.from("editorial_content").delete().eq("id", item.id);
    if (error) return onMessage("No se pudo eliminar: " + error.message);
    onItemsChange(current => current.filter(x => x.id !== item.id && x.parent_id !== item.id));
    onMessage("Contenido eliminado.");
  };
  const updateStatus = async (item, status) => {
    const { error } = await supabase.from("editorial_content").update({ status }).eq("id", item.id);
    if (error) return onMessage("No se pudo cambiar el estado: " + error.message);
    onItemsChange(current => current.map(x => x.id === item.id ? { ...x, status } : x));
    onMessage("Estado editorial actualizado.");
  };
  return <section className="admin-section">
    <div className="admin-section-head"><div><h2>Gestor editorial</h2><p>Organiza categorías, temas, subtemas y conceptos con relaciones jerárquicas.</p></div><span>{items.length} registros</span></div>
    <div className="admin-toolbar"><input className="admin-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar contenido…"/><button onClick={startNew}><Plus size={14}/> Nuevo contenido</button></div>
    {open && <form className="admin-editor-form" onSubmit={save}>
      <div className="admin-section-head"><div><h3>{editingId ? "Editar contenido" : "Crear contenido"}</h3><p>Los niveles inferiores requieren un elemento superior.</p></div><button type="button" className="admin-icon-action" onClick={() => setOpen(false)} aria-label="Cerrar"><X size={16}/></button></div>
      <div className="admin-form-grid">
        <label>Tipo de contenido<select value={form.content_type} onChange={e => changeType(e.target.value)}>{TYPES.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
        <label>Título<input value={form.title} onChange={e => setForm(v => ({ ...v, title: e.target.value }))} required maxLength={180}/></label>
        <label>Slug<input value={form.slug} onChange={e => setForm(v => ({ ...v, slug: e.target.value }))} placeholder={slugify(form.title)}/></label>
        {type.parent && <label>Elemento superior<select value={form.parent_id} onChange={e => setForm(v => ({ ...v, parent_id: e.target.value }))} required><option value="">Seleccionar {label(type.parent).toLowerCase()}…</option>{parentOptions.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
        <label>Estado<select value={form.status} onChange={e => setForm(v => ({ ...v, status: e.target.value }))}><option value="draft">Borrador</option><option value="review">En revisión</option><option value="published">Publicado</option><option value="archived">Archivado</option></select></label>
        <label>Orden<input type="number" value={form.sort_order} onChange={e => setForm(v => ({ ...v, sort_order: e.target.value }))}/></label>
        <label className="wide">Resumen<input value={form.summary} onChange={e => setForm(v => ({ ...v, summary: e.target.value }))} maxLength={500}/></label>
        <label className="wide">Desarrollo<textarea rows="6" value={form.body} onChange={e => setForm(v => ({ ...v, body: e.target.value }))}/></label>
      </div>
      <div className="admin-form-actions"><button type="button" className="secondary" onClick={() => setOpen(false)}>Cancelar</button><button type="submit" disabled={saving}><Save size={14}/>{saving ? "Guardando…" : "Guardar contenido"}</button></div>
    </form>}
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Contenido</th><th>Nivel</th><th>Elemento superior</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{filtered.map(item => <tr key={item.id}><td><strong>{item.title}</strong><small>{item.slug || item.summary || "Sin descripción"}</small></td><td>{label(item.content_type)}</td><td>{item.parent_id ? parentName(item) : "—"}</td><td><select value={item.status} onChange={e => updateStatus(item, e.target.value)}><option value="draft">Borrador</option><option value="review">En revisión</option><option value="published">Publicado</option><option value="archived">Archivado</option></select></td><td><div className="admin-row-actions"><button onClick={() => startEdit(item)}><Pencil size={13}/> Editar</button><button className="danger" onClick={() => remove(item)}><Trash2 size={13}/> Eliminar</button></div></td></tr>)}</tbody></table>{!filtered.length && <p className="admin-empty">No hay contenido que coincida con la búsqueda.</p>}</div>
    <p className="admin-note">La jerarquía se construye en orden: categoría → tema → subtema → concepto. Al eliminar un nivel, Supabase elimina también sus descendientes.</p>
  </section>;
}
