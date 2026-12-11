import { useState, useMemo } from 'react';
import {
  Flame,
  Plus,
  Trash2,
  X,
  Pencil,
  Check,
  Calendar,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { CORTE_OPTIONS, formatKg, getEstufaStatus } from '../utils/calculations';

export default function EstufasSection({ estufas, onAddEstufa, onUpdateEstufa, onDeleteEstufa }) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [statusFilter, setStatusFilter] = useState('Todas'); // 'Todas' | 'Incompletas' | 'Completadas'
  const [corteFilter, setCorteFilter] = useState('Todos');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [form, setForm] = useState({
    estufa_nro: '',
    nro_orden: '',
    corte: 'Bajera',
    fecha_carga: new Date().toISOString().slice(0, 10),
    fecha_entrega: '',
    total_cajas_boleta: '',
    total_kg_boleta: '',
    cajas_acumuladas: '0',
  });
  const [saving, setSaving] = useState(false);

  const counts = useMemo(() => {
    let completadas = 0;
    let incompletas = 0;
    for (const e of estufas) {
      const st = getEstufaStatus(e).status;
      if (st === 'VERDE') completadas += 1;
      else incompletas += 1;
    }
    return { total: estufas.length, completadas, incompletas };
  }, [estufas]);

  const availableCortes = useMemo(() => {
    const set = new Set(CORTE_OPTIONS);
    for (const e of estufas) {
      if (Array.isArray(e.desglose_cortes) && e.desglose_cortes.length > 0) {
        e.desglose_cortes.forEach((seg) => seg.corte && set.add(seg.corte));
      } else if (e.corte) {
        set.add(e.corte);
      }
    }
    return ['Todos', ...Array.from(set)];
  }, [estufas]);

  const filteredEstufas = useMemo(() => {
    return [...estufas]
      .filter((e) => {
        const st = getEstufaStatus(e).status;
        if (statusFilter === 'Completadas' && st !== 'VERDE') return false;
        if (statusFilter === 'Incompletas' && st === 'VERDE') return false;
        if (corteFilter !== 'Todos') {
          if (Array.isArray(e.desglose_cortes) && e.desglose_cortes.length > 0) {
            return e.desglose_cortes.some((seg) => seg.corte === corteFilter);
          }
          if ((e.corte || '') !== corteFilter) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const order = { AMARILLO: 0, ROJO: 1, VERDE: 2 };
        const stA = getEstufaStatus(a).status;
        const stB = getEstufaStatus(b).status;
        return order[stA] - order[stB];
      });
  }, [estufas, statusFilter, corteFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.estufa_nro || !form.total_cajas_boleta || !form.total_kg_boleta) return;
    setSaving(true);
    try {
      await onAddEstufa(form);
      setForm({
        estufa_nro: '',
        nro_orden: '',
        corte: 'Bajera',
        fecha_carga: new Date().toISOString().slice(0, 10),
        fecha_entrega: '',
        total_cajas_boleta: '',
        total_kg_boleta: '',
        cajas_acumuladas: '0',
      });
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (estufa) => {
    setEditingId(estufa.id);
    setEditDraft({
      nro_orden: estufa.nro_orden || '',
      corte: estufa.corte || 'Bajera',
      fecha_carga: estufa.fecha_carga || '',
      fecha_entrega: estufa.fecha_entrega || '',
      cajas_acumuladas: estufa.cajas_acumuladas,
      total_cajas_boleta: estufa.total_cajas_boleta,
      total_kg_boleta: estufa.total_kg_boleta,
    });
  };

  const saveEdit = async (id) => {
    await onUpdateEstufa(id, editDraft);
    setEditingId(null);
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3.5 sm:p-4">
      {/* Encabezado Acordeón */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="flex flex-1 items-center gap-2 text-left"
        >
          <span className="rounded-lg bg-zinc-800 p-1 text-zinc-300">
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </span>
          <Flame className="h-4 w-4 text-amber-400" />
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              2. Semáforo de Estufas
            </h2>
            <span className="rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
              {counts.total} {counts.total === 1 ? 'Estufa' : 'Estufas'} ({counts.completadas}{' '}
              Completadas · {counts.incompletas} Incompletas)
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!isExpanded) setIsExpanded(true);
            setShowForm((v) => !v);
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
        >
          {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showForm ? 'Cancelar' : 'Nueva boleta'}
        </button>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-3">
          {/* Filtros rápidos por Estado y Corte */}
          <div className="flex flex-col gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-zinc-500">Estado:</span>
              {['Todas', 'Incompletas', 'Completadas'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    statusFilter === st
                      ? 'bg-emerald-500 text-zinc-950 font-semibold'
                      : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-zinc-500">Corte:</span>
              {availableCortes.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCorteFilter(c)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    corteFilter === c
                      ? 'bg-sky-500 text-zinc-950 font-semibold'
                      : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-2 gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3 sm:grid-cols-4"
            >
              <input
                type="text"
                placeholder="Estufa N° (ej: 8)"
                value={form.estufa_nro}
                onChange={(e) => setForm({ ...form, estufa_nro: e.target.value })}
                required
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="text"
                placeholder="N° Orden (ej: 00000134)"
                value={form.nro_orden}
                onChange={(e) => setForm({ ...form, nro_orden: e.target.value })}
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
              <select
                value={form.corte}
                onChange={(e) => setForm({ ...form, corte: e.target.value })}
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                {CORTE_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                placeholder="Hechas hoy (ej: 0)"
                value={form.cajas_acumuladas}
                onChange={(e) => setForm({ ...form, cajas_acumuladas: e.target.value })}
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="number"
                min="1"
                placeholder="Total cajas boleta"
                value={form.total_cajas_boleta}
                onChange={(e) => setForm({ ...form, total_cajas_boleta: e.target.value })}
                required
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="number"
                step="0.1"
                min="1"
                placeholder="Total kg boleta"
                value={form.total_kg_boleta}
                onChange={(e) => setForm({ ...form, total_kg_boleta: e.target.value })}
                required
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
              <div>
                <label className="mb-0.5 block text-[10px] text-zinc-400">Fecha carga</label>
                <input
                  type="date"
                  value={form.fecha_carga}
                  onChange={(e) => setForm({ ...form, fecha_carga: e.target.value })}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] text-zinc-400">Fecha entrega</label>
                <input
                  type="date"
                  value={form.fecha_entrega}
                  onChange={(e) => setForm({ ...form, fecha_entrega: e.target.value })}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="col-span-2 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 sm:col-span-4"
              >
                {saving ? 'Guardando...' : 'Agregar boleta'}
              </button>
            </form>
          )}

          {filteredEstufas.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-6 text-center text-sm text-zinc-400">
              No hay estufas que coincidan con el filtro seleccionado.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredEstufas.map((estufa) => {
                const st = getEstufaStatus(estufa);
                const isEditing = editingId === estufa.id;

                return (
                  <div
                    key={estufa.id}
                    className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-base font-bold text-zinc-100">
                              Estufa N° {estufa.estufa_nro}
                            </span>
                            {estufa.corte && (
                              <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                                {estufa.corte}
                              </span>
                            )}
                            {estufa.nro_orden && (
                              <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                                #{estufa.nro_orden}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-zinc-400">
                            {estufa.total_kg_boleta} kg · {formatKg(estufa.promedio_kg_caja)}{' '}
                            kg/caja
                          </p>
                          {(estufa.variedad || estufa.lote) && !isEditing && (
                            <p className="mt-0.5 text-[11px] text-zinc-400">
                              {estufa.variedad ? `Var: ${estufa.variedad}` : ''}
                              {estufa.variedad && estufa.lote ? ' · ' : ''}
                              {estufa.lote ? `Lote: ${estufa.lote}` : ''}
                            </p>
                          )}
                          {estufa.nota && !isEditing && (
                            <p className="mt-0.5 text-[11px] text-amber-300/90">{estufa.nota}</p>
                          )}
                          {(estufa.fecha_carga || estufa.fecha_entrega) && !isEditing && (
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-zinc-500">
                              <Calendar className="h-3 w-3" />
                              <span>
                                {estufa.fecha_carga ? `Carga: ${estufa.fecha_carga}` : ''}
                                {estufa.fecha_carga && estufa.fecha_entrega ? ' · ' : ''}
                                {estufa.fecha_entrega ? `Entrega: ${estufa.fecha_entrega}` : ''}
                              </span>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => saveEdit(estufa.id)}
                                className="rounded-lg p-1.5 text-emerald-400 hover:bg-zinc-800"
                                title="Guardar"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800"
                                title="Cancelar"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(estufa)}
                                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                                title="Editar estufa"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteEstufa(estufa.id)}
                                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400"
                                title="Eliminar estufa"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] text-zinc-400">Corte</label>
                            <select
                              value={editDraft.corte}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, corte: e.target.value })
                              }
                              className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                            >
                              {CORTE_OPTIONS.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] text-zinc-400">Hechas</label>
                            <input
                              type="number"
                              min="0"
                              value={editDraft.cajas_acumuladas}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, cajas_acumuladas: e.target.value })
                              }
                              className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-zinc-400">Total cajas</label>
                            <input
                              type="number"
                              min="1"
                              value={editDraft.total_cajas_boleta}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, total_cajas_boleta: e.target.value })
                              }
                              className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-zinc-400">Kg boleta</label>
                            <input
                              type="number"
                              step="0.1"
                              value={editDraft.total_kg_boleta}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, total_kg_boleta: e.target.value })
                              }
                              className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-zinc-400">Fecha carga</label>
                            <input
                              type="date"
                              value={editDraft.fecha_carga}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, fecha_carga: e.target.value })
                              }
                              className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-zinc-400">
                              Fecha entrega
                            </label>
                            <input
                              type="date"
                              value={editDraft.fecha_entrega}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, fecha_entrega: e.target.value })
                              }
                              className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${st.badgeClass}`}
                          >
                            <span>{st.emoji}</span>
                            <span>{st.label}</span>
                          </span>
                          <span className="text-xs font-semibold text-zinc-200">{st.detail}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${st.barClass}`}
                          style={{ width: `${st.progressPct}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-zinc-500">
                        <span>
                          {estufa.cajas_acumuladas}/{estufa.total_cajas_boleta} cajas
                        </span>
                        <span>{st.progressPct}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
