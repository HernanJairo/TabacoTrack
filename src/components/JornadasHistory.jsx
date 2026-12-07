import { useState } from 'react';
import { CalendarDays, Users, Bus, Trash2, Pencil, Check, X } from 'lucide-react';
import { DEFAULT_PRECIO_KG, formatCurrency, formatKg } from '../utils/calculations';

export default function JornadasHistory({
  jornadas,
  estufas = [],
  precioKgActual,
  onUpdateJornada,
  onDeleteJornada,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  const estufaCorteMap = new Map(
    estufas.map((e) => [String(e.estufa_nro).trim(), e.corte || ''])
  );

  const startEdit = (j) => {
    setEditingId(j.id);
    setEditDraft({
      etiqueta_dia: j.etiqueta_dia || '',
      fecha: j.fecha || '',
      total_cajas_dia: j.total_cajas_dia || 0,
      mis_kilos_dia: j.mis_kilos_dia || 0,
      transporte: j.transporte || 'Colectivo',
      gasto_viaje: j.gasto_viaje ?? 1400,
      notas: j.notas || '',
    });
  };

  const saveEdit = async (id) => {
    await onUpdateJornada(id, {
      ...editDraft,
      total_cajas_dia: Number(editDraft.total_cajas_dia) || 0,
      mis_kilos_dia: Number(editDraft.mis_kilos_dia) || 0,
      gasto_viaje: Number(editDraft.gasto_viaje) || 0,
    });
    setEditingId(null);
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <CalendarDays className="h-4 w-4 text-emerald-400" />
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          3. Historial por Día
        </h2>
      </div>

      {jornadas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-6 text-center text-sm text-zinc-400">
          Aún no hay jornadas registradas. Tocá <strong>⚡ Pegar Actualización Rápida</strong> para
          registrar tu primer día.
        </div>
      ) : (
        <div className="space-y-2.5">
          {jornadas.map((j) => {
            const isEditing = editingId === j.id;
            const tuPagoDia = Math.round(
              (Number(j.mis_kilos_dia) || 0) * (Number(precioKgActual) || DEFAULT_PRECIO_KG)
            );
            const gastoViaje = Number(j.gasto_viaje) || 0;

            return (
              <article
                key={j.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-zinc-100">
                        {j.etiqueta_dia || 'Jornada'}
                      </h3>
                      <span className="text-xs text-zinc-500">{j.fecha}</span>
                    </div>
                    {j.notas && !isEditing && (
                      <p className="mt-0.5 text-xs text-zinc-400">{j.notas}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300"
                      title="Tu Pago del día (tus kilos × precio/kg)"
                    >
                      Tu Pago: {formatCurrency(tuPagoDia)}
                    </span>

                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => saveEdit(j.id)}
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
                          onClick={() => startEdit(j)}
                          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                          title="Editar jornada"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteJornada(j.id)}
                          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400"
                          title="Eliminar jornada"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div>
                      <label className="block text-[10px] text-zinc-400">Día</label>
                      <input
                        type="text"
                        value={editDraft.etiqueta_dia}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, etiqueta_dia: e.target.value })
                        }
                        className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-400">Cajas</label>
                      <input
                        type="number"
                        value={editDraft.total_cajas_dia}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, total_cajas_dia: e.target.value })
                        }
                        className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-400">Tus kg</label>
                      <input
                        type="number"
                        step="0.1"
                        value={editDraft.mis_kilos_dia}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, mis_kilos_dia: e.target.value })
                        }
                        className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-400">Pasaje / Viaje ($)</label>
                      <input
                        type="number"
                        value={editDraft.gasto_viaje}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, gasto_viaje: e.target.value })
                        }
                        className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-4">
                      <input
                        type="text"
                        placeholder="Notas..."
                        value={editDraft.notas}
                        onChange={(e) => setEditDraft({ ...editDraft, notas: e.target.value })}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Fracciones por estufa con su corte */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {(j.items || []).map((item, idx) => {
                        const total = Number(item.total_cajas_boleta) || 0;
                        const acum = Number(item.cajas_acumuladas_post ?? item.cajas_hechas) || 0;
                        const faltan = Math.max(0, total - acum);
                        const isComplete = total > 0 && acum >= total;
                        const corte =
                          item.corte || estufaCorteMap.get(String(item.estufa_nro).trim()) || '';

                        return (
                          <div
                            key={`${j.id}-${item.estufa_nro}-${idx}`}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium ${
                              isComplete
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                            }`}
                          >
                            <span>
                              Estufa {item.estufa_nro}
                              {corte ? ` (${corte})` : ''}: {item.cajas_hechas}/{total}
                            </span>
                            <span>{isComplete ? '🟢' : `🟡 - Faltan ${faltan}`}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Detalle completo del día */}
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-zinc-800/80 pt-2.5 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-[10px] text-zinc-500">Equipo</span>
                        <div className="font-medium text-zinc-200">
                          {formatKg(j.kilos_equipo_dia)} kg ({j.total_cajas_dia} cj)
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500">Tus kilos</span>
                        <div className="font-bold text-emerald-300">
                          {formatKg(j.mis_kilos_dia)} kg{' '}
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-normal text-zinc-500">
                            <Users className="h-3 w-3" />
                            {j.integrantes_dia}
                          </span>
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500">Tu Pago del día</span>
                        <div className="font-semibold text-zinc-100">
                          {formatCurrency(tuPagoDia)}
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500">Gasto de viaje</span>
                        <div className="inline-flex items-center gap-1 font-medium text-rose-300">
                          <Bus className="h-3 w-3 shrink-0" />
                          <span>-{formatCurrency(gastoViaje)}</span>
                        </div>
                        {j.transporte && (
                          <div className="truncate text-[10px] text-zinc-500">{j.transporte}</div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
