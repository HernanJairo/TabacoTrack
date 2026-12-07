import { useState } from 'react';
import { Flame, Plus, Trash2, X, Pencil, Check } from 'lucide-react';
import { formatKg, getEstufaStatus } from '../utils/calculations';

export default function EstufasSection({ estufas, onAddEstufa, onUpdateEstufa, onDeleteEstufa }) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [form, setForm] = useState({
    estufa_nro: '',
    nro_orden: '',
    total_cajas_boleta: '',
    total_kg_boleta: '',
    cajas_acumuladas: '0',
  });
  const [saving, setSaving] = useState(false);

  const sortedEstufas = [...estufas].sort((a, b) => {
    const order = { AMARILLO: 0, ROJO: 1, VERDE: 2 };
    const stA = getEstufaStatus(a).status;
    const stB = getEstufaStatus(b).status;
    return order[stA] - order[stB];
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.estufa_nro || !form.total_cajas_boleta || !form.total_kg_boleta) return;
    setSaving(true);
    try {
      await onAddEstufa(form);
      setForm({
        estufa_nro: '',
        nro_orden: '',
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
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-amber-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            2. Semáforo de Estufas
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
        >
          {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showForm ? 'Cancelar' : 'Nueva boleta'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-2 gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3 sm:grid-cols-6"
        >
          <input
            type="text"
            placeholder="Estufa N°"
            value={form.estufa_nro}
            onChange={(e) => setForm({ ...form, estufa_nro: e.target.value })}
            required
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="text"
            placeholder="N° Orden"
            value={form.nro_orden}
            onChange={(e) => setForm({ ...form, nro_orden: e.target.value })}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Hechas"
            value={form.cajas_acumuladas}
            onChange={(e) => setForm({ ...form, cajas_acumuladas: e.target.value })}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="number"
            min="1"
            placeholder="Total cajas"
            value={form.total_cajas_boleta}
            onChange={(e) => setForm({ ...form, total_cajas_boleta: e.target.value })}
            required
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="number"
            step="0.1"
            min="1"
            placeholder="Kg boleta"
            value={form.total_kg_boleta}
            onChange={(e) => setForm({ ...form, total_kg_boleta: e.target.value })}
            required
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Agregar'}
          </button>
        </form>
      )}

      {sortedEstufas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-6 text-center text-sm text-zinc-400">
          Todavía no hay estufas cargadas. Tocá <strong>⚡ Pegar Actualización Rápida</strong> o{' '}
          <strong>Cargar inicial</strong>.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sortedEstufas.map((estufa) => {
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
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-zinc-100">
                          Estufa N° {estufa.estufa_nro}
                        </span>
                        {estufa.nro_orden && (
                          <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-400">
                            #{estufa.nro_orden}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {estufa.total_kg_boleta} kg · {formatKg(estufa.promedio_kg_caja)} kg/caja
                      </p>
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
                    <div className="mt-3 grid grid-cols-3 gap-2">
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
                        <label className="block text-[10px] text-zinc-400">Total</label>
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
    </section>
  );
}
