import { useState, useMemo } from 'react';
import {
  CalendarDays,
  Users,
  Bus,
  Trash2,
  Pencil,
  Check,
  X,
  Package,
  Calendar,
} from 'lucide-react';
import { DEFAULT_PRECIO_KG, formatCurrency, formatKg, round2 } from '../utils/calculations';

function formatMonthLabel(ym) {
  const [year, month] = ym.split('-').map(Number);
  if (!year || !month) return ym;
  const date = new Date(year, month - 1, 1);
  const label = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function buildMonthDays(ym) {
  const [year, month] = ym.split('-').map(Number);
  if (!year || !month) return { offset: 0, days: [] };
  const firstDay = new Date(year, month - 1, 1).getDay(); // 0=Dom .. 6=Sab
  const offset = (firstDay + 6) % 7; // Lunes=0 .. Domingo=6
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push({ day: d, iso });
  }
  return { offset, days };
}

export default function JornadasHistory({
  jornadas,
  estufas = [],
  precioKgActual,
  onUpdateJornada,
  onDeleteJornada,
}) {
  const [monthFilter, setMonthFilter] = useState('Todos');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedDay, setSelectedDay] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  const precioBase = Number(precioKgActual) || DEFAULT_PRECIO_KG;

  const estufaCorteMap = useMemo(
    () => new Map(estufas.map((e) => [String(e.estufa_nro).trim(), e.corte || ''])),
    [estufas]
  );

  // Meses disponibles detectados automáticamente
  const availableMonths = useMemo(() => {
    const set = new Set();
    for (const j of jornadas) {
      if (j.fecha && j.fecha.length >= 7) {
        set.add(j.fecha.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [jornadas]);

  const workedDatesSet = useMemo(() => {
    return new Set(jornadas.map((j) => j.fecha).filter(Boolean));
  }, [jornadas]);

  const calendarMonth =
    monthFilter !== 'Todos' ? monthFilter : availableMonths[0] || new Date().toISOString().slice(0, 7);
  const calendarGrid = useMemo(() => buildMonthDays(calendarMonth), [calendarMonth]);

  const filteredJornadas = useMemo(() => {
    return jornadas.filter((j) => {
      const f = j.fecha || '';
      if (selectedDay && f !== selectedDay) return false;
      if (monthFilter !== 'Todos' && !f.startsWith(monthFilter)) return false;
      if (dateFrom && f < dateFrom) return false;
      if (dateTo && f > dateTo) return false;
      return true;
    });
  }, [jornadas, monthFilter, dateFrom, dateTo, selectedDay]);

  const filteredTotals = useMemo(() => {
    const cajas = filteredJornadas.reduce((acc, j) => acc + (Number(j.total_cajas_dia) || 0), 0);
    const misKilos = round2(
      filteredJornadas.reduce((acc, j) => acc + (Number(j.mis_kilos_dia) || 0), 0)
    );
    const tuPago = Math.round(misKilos * precioBase);
    return { count: filteredJornadas.length, cajas, misKilos, tuPago };
  }, [filteredJornadas, precioBase]);

  const hasActiveFilters =
    monthFilter !== 'Todos' || Boolean(dateFrom) || Boolean(dateTo) || Boolean(selectedDay);

  const clearFilters = () => {
    setMonthFilter('Todos');
    setDateFrom('');
    setDateTo('');
    setSelectedDay('');
  };

  const startEdit = (j) => {
    setEditingId(j.id);
    setEditDraft({
      etiqueta_dia: j.etiqueta_dia || '',
      fecha: j.fecha || '',
      total_cajas_dia: j.total_cajas_dia || 0,
      mis_kilos_dia: j.mis_kilos_dia || 0,
      transporte: j.transporte || 'Colectivo (Ida y vuelta)',
      gasto_viaje: j.gasto_viaje ?? 2800,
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-emerald-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            3. Historial por Día
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowCalendar((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
            showCalendar
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          {showCalendar ? 'Ocultar calendario' : 'Mini calendario'}
        </button>
      </div>

      {/* Filtros por Mes y Rango */}
      <div className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMonthFilter('Todos');
              setSelectedDay('');
            }}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              monthFilter === 'Todos'
                ? 'bg-emerald-500 font-semibold text-zinc-950'
                : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            Todos
          </button>
          {availableMonths.map((ym) => (
            <button
              key={ym}
              type="button"
              onClick={() => {
                setMonthFilter(ym);
                setSelectedDay('');
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                monthFilter === ym
                  ? 'bg-emerald-500 font-semibold text-zinc-950'
                  : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              {formatMonthLabel(ym)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-zinc-500">Desde:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setSelectedDay('');
              }}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-200 sm:w-auto"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-zinc-500">Hasta:</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setSelectedDay('');
              }}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-200 sm:w-auto"
            />
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="col-span-2 rounded-lg border border-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-300 hover:bg-zinc-800 sm:col-span-1"
            >
              Limpiar
            </button>
          )}
        </div>

        {/* Mini calendario interactivo */}
        {showCalendar && (
          <div className="border-t border-zinc-800/80 pt-2.5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-200">
                {formatMonthLabel(calendarMonth)}
              </span>
              {selectedDay && (
                <span className="text-[11px] text-emerald-300">
                  Día seleccionado: {selectedDay}
                </span>
              )}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-zinc-500">
              {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {Array.from({ length: calendarGrid.offset }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {calendarGrid.days.map(({ day, iso }) => {
                const isWorked = workedDatesSet.has(iso);
                const isSelected = selectedDay === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={!isWorked}
                    onClick={() => setSelectedDay((prev) => (prev === iso ? '' : iso))}
                    className={`rounded-lg py-1 text-xs font-medium transition ${
                      isSelected
                        ? 'bg-emerald-500 font-bold text-zinc-950'
                        : isWorked
                          ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-500/25'
                          : 'text-zinc-600'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Resumen de totales filtrados */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2 text-xs">
          <span className="text-zinc-400">
            Mostrando <strong className="text-zinc-200">{filteredTotals.count}</strong>{' '}
            {filteredTotals.count === 1 ? 'jornada' : 'jornadas'}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-zinc-300">
              📦 <strong>{filteredTotals.cajas}</strong> cajas
            </span>
            <span className="text-emerald-300">
              <strong>{formatKg(filteredTotals.misKilos)} kg</strong> tuyos
            </span>
            <span className="font-bold text-emerald-400">
              {formatCurrency(filteredTotals.tuPago)}
            </span>
          </div>
        </div>
      </div>

      {filteredJornadas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-6 text-center text-sm text-zinc-400">
          {jornadas.length === 0
            ? 'Aún no hay jornadas registradas. Tocá ⚡ Pegar Actualización Rápida para registrar tu primer día.'
            : 'No hay jornadas para el filtro seleccionado.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredJornadas.map((j) => {
            const isEditing = editingId === j.id;
            const tuPagoDia = Math.round((Number(j.mis_kilos_dia) || 0) * precioBase);
            const gastoViaje = Number(j.gasto_viaje) || 0;

            return (
              <article
                key={j.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-zinc-100">
                        {j.etiqueta_dia || 'Jornada'}
                      </h3>
                      <span className="text-xs text-zinc-500">{j.fecha}</span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                        <Package className="h-3 w-3" />
                        {j.total_cajas_dia} cajas
                      </span>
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
