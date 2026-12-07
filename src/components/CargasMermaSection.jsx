import { useState } from 'react';
import { Truck, Plus, X, Pencil, Check, Trash2 } from 'lucide-react';
import {
  CORTE_OPTIONS,
  DEFAULT_PRECIO_KG,
  formatCurrency,
  formatKg,
  round2,
} from '../utils/calculations';

export default function CargasMermaSection({
  cargas = [],
  precioKgActual,
  onAddCarga,
  onUpdateCarga,
  onDeleteCarga,
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [form, setForm] = useState({
    fecha_carga: new Date().toISOString().slice(0, 10),
    fecha_liquidacion: '',
    corte: 'Bajera',
    kilos_boleta_galpon: '',
    kilos_reales_liquidacion: '',
  });
  const [saving, setSaving] = useState(false);

  const precioBase = Number(precioKgActual) || DEFAULT_PRECIO_KG;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.kilos_boleta_galpon) return;
    setSaving(true);
    try {
      await onAddCarga(form);
      setForm({
        fecha_carga: new Date().toISOString().slice(0, 10),
        fecha_liquidacion: '',
        corte: 'Bajera',
        kilos_boleta_galpon: '',
        kilos_reales_liquidacion: '',
      });
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (c) => {
    setEditingId(c.id);
    setEditDraft({
      fecha_carga: c.fecha_carga || '',
      fecha_liquidacion: c.fecha_liquidacion || new Date().toISOString().slice(0, 10),
      corte: c.corte || 'Bajera',
      kilos_boleta_galpon: c.kilos_boleta_galpon ?? '',
      kilos_reales_liquidacion:
        c.kilos_reales_liquidacion !== null && c.kilos_reales_liquidacion !== undefined
          ? c.kilos_reales_liquidacion
          : '',
    });
  };

  const saveEdit = async (id) => {
    await onUpdateCarga(id, editDraft);
    setEditingId(null);
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-sky-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            4. Control de Cargas y Merma (Galpón vs. Liquidación Real)
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
        >
          {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showForm ? 'Cancelar' : 'Nueva carga'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-2 gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3 sm:grid-cols-5"
        >
          <div>
            <label className="mb-0.5 block text-[10px] text-zinc-400">Fecha envío</label>
            <input
              type="date"
              value={form.fecha_carga}
              onChange={(e) => setForm({ ...form, fecha_carga: e.target.value })}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
            />
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] text-zinc-400">Corte</label>
            <select
              value={form.corte}
              onChange={(e) => setForm({ ...form, corte: e.target.value })}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
            >
              {CORTE_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] text-zinc-400">Kg Boleta Galpón</label>
            <input
              type="number"
              step="0.1"
              min="1"
              placeholder="Ej: 1084"
              value={form.kilos_boleta_galpon}
              onChange={(e) => setForm({ ...form, kilos_boleta_galpon: e.target.value })}
              required
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-500"
            />
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] text-zinc-400">
              Kg Reales (opcional)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="Vacío si está en tránsito"
              value={form.kilos_reales_liquidacion}
              onChange={(e) => setForm({ ...form, kilos_reales_liquidacion: e.target.value })}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-500"
            />
          </div>
          <div className="col-span-2 flex items-end sm:col-span-1">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Registrar'}
            </button>
          </div>
        </form>
      )}

      {cargas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-5 text-center text-xs text-zinc-400">
          Todavía no hay envíos/cargas registradas. Tocá <strong>Nueva carga</strong> para controlar
          la merma entre la boleta del galpón y la liquidación real.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {cargas.map((c) => {
            const isEditing = editingId === c.id;
            const kgGalpon = Number(c.kilos_boleta_galpon) || 0;
            const hasReales =
              c.kilos_reales_liquidacion !== null && c.kilos_reales_liquidacion !== undefined;
            const kgReales = hasReales ? Number(c.kilos_reales_liquidacion) : null;
            const diffKg = hasReales ? round2(kgReales - kgGalpon) : null;
            const pctMerma =
              hasReales && kgGalpon > 0 ? round2(((kgReales - kgGalpon) / kgGalpon) * 100) : null;
            const pagoReal = hasReales ? Math.round(kgReales * precioBase) : null;

            return (
              <div
                key={c.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                        {c.corte}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          hasReales
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                        }`}
                      >
                        {hasReales ? '🟢 Liquidada' : '🟡 En tránsito / Esperando boleta'}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      Envío: {c.fecha_carga}
                      {c.fecha_liquidacion ? ` · Liquidación: ${c.fecha_liquidacion}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => saveEdit(c.id)}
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
                          onClick={() => startEdit(c)}
                          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                          title="Cargar liquidación real / editar"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCarga(c.id)}
                          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400"
                          title="Eliminar carga"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-zinc-400">Kg Galpón</label>
                      <input
                        type="number"
                        step="0.1"
                        value={editDraft.kilos_boleta_galpon}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, kilos_boleta_galpon: e.target.value })
                        }
                        className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-emerald-400">
                        Kg Reales Liquidación
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Vacío = pendiente"
                        value={editDraft.kilos_reales_liquidacion}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, kilos_reales_liquidacion: e.target.value })
                        }
                        className="mt-0.5 w-full rounded-lg border border-emerald-500/40 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-400">Fecha liquidación</label>
                      <input
                        type="date"
                        value={editDraft.fecha_liquidacion}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, fecha_liquidacion: e.target.value })
                        }
                        className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-400">Corte</label>
                      <select
                        value={editDraft.corte}
                        onChange={(e) => setEditDraft({ ...editDraft, corte: e.target.value })}
                        className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                      >
                        {CORTE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 border-t border-zinc-800/80 pt-2.5 text-xs sm:grid-cols-4">
                    <div>
                      <span className="text-[10px] text-zinc-500">Galpón</span>
                      <div className="font-semibold text-zinc-200">{formatKg(kgGalpon)} kg</div>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500">Real Liquidación</span>
                      <div className="font-semibold text-zinc-100">
                        {hasReales ? `${formatKg(kgReales)} kg` : 'Pendiente'}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500">Diferencia / Merma</span>
                      <div
                        className={`font-semibold ${
                          !hasReales
                            ? 'text-zinc-500'
                            : diffKg >= 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                        }`}
                      >
                        {hasReales
                          ? `${diffKg > 0 ? '+' : ''}${formatKg(diffKg)} kg (${pctMerma > 0 ? '+' : ''}${pctMerma}%)`
                          : '—'}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500">Pago Real (${precioBase}/kg)</span>
                      <div className="font-bold text-emerald-300">
                        {hasReales ? formatCurrency(pagoReal) : '—'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
