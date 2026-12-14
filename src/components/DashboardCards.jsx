import { useState, useEffect, useMemo } from 'react';
import { Scale, Wallet, TrendingUp, Check, Layers, BarChart3, Bus } from 'lucide-react';
import {
  computeCampaignAverages,
  computeCorteStats,
  DEFAULT_PRECIO_KG,
  formatCurrency,
  formatKg,
} from '../utils/calculations';

const PRESET_PRECIOS = [250, 300, 340, 360];

export default function DashboardCards({
  estufas = [],
  jornadas,
  adelantos,
  precioKgActual,
  onSavePrecioKg,
}) {
  const [simPrecio, setSimPrecio] = useState(precioKgActual || DEFAULT_PRECIO_KG);
  const [savingPrecio, setSavingPrecio] = useState(false);

  useEffect(() => {
    if (precioKgActual) {
      setSimPrecio(precioKgActual);
    }
  }, [precioKgActual]);

  const precioBase = Number(precioKgActual) || DEFAULT_PRECIO_KG;

  const stats = useMemo(
    () => computeCampaignAverages({ jornadas, adelantos, precioKgActual: precioBase }),
    [jornadas, adelantos, precioBase]
  );

  const gananciaSimulada = Math.round(stats.misKilosAcumulados * simPrecio);
  const extraRetroactivo = gananciaSimulada - stats.tuPagoTotal;
  const saldoPendienteCobrar = stats.tuPagoTotal - stats.totalAdelantos;
  const saldoPendienteSimulado = gananciaSimulada - stats.totalAdelantos;

  const kilosPorCorte = useMemo(
    () => computeCorteStats({ estufas, jornadas }),
    [jornadas, estufas]
  );

  const handleApplyPrecio = async () => {
    setSavingPrecio(true);
    try {
      await onSavePrecioKg(simPrecio);
    } finally {
      setSavingPrecio(false);
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Resumen Acumulado y Promedios
        </h2>
        <span className="text-xs text-zinc-500">Precio base: ${precioBase}/kg</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* 1. Total Ganado Acumulado (Monto Bruto Puro) */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">
              Total Ganado Acumulado (${precioBase}/kg)
            </span>
            <Scale className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-400">
            {formatCurrency(stats.tuPagoTotal)}
          </div>
          <p className="mt-1.5 text-xs text-zinc-400">
            <strong className="text-zinc-200">{formatKg(stats.misKilosAcumulados)} kg</strong>{' '}
            tuyos ·{' '}
            <strong className="text-zinc-200">{formatCurrency(stats.promedioPagoDia)}/día</strong>{' '}
            ({stats.totalDias} {stats.totalDias === 1 ? 'jornada' : 'jornadas'})
          </p>
        </div>

        {/* 2. Cuenta Corriente: Adelantos vs. Saldo a Cobrar */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">
              Cuenta Corriente: Adelantos vs. Saldo a Cobrar
            </span>
            <Wallet className="h-4 w-4 text-sky-400" />
          </div>
          <div
            className={`mt-1.5 text-2xl font-bold ${
              saldoPendienteCobrar >= 0 ? 'text-sky-300' : 'text-rose-400'
            }`}
          >
            {formatCurrency(saldoPendienteCobrar)}{' '}
            <span className="text-xs font-normal text-zinc-400">saldo a cobrar</span>
          </div>
          <div className="mt-1.5 space-y-1 text-xs text-zinc-400">
            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
              <span>
                Total Producido:{' '}
                <strong className="text-zinc-200">{formatCurrency(stats.tuPagoTotal)}</strong>
              </span>
              <span>
                Adelantos Cobrados:{' '}
                <strong className="text-rose-300">-{formatCurrency(stats.totalAdelantos)}</strong>
              </span>
            </div>
            {adelantos.length > 0 && (
              <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-zinc-500">
                {adelantos.map((a) => (
                  <span key={a.id}>
                    • {a.fecha}: {formatCurrency(a.monto)} ({a.descripcion || a.concepto})
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Promedios por Jornada */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-semibold text-zinc-100">
              Promedios por Jornada
            </span>
          </div>
          {stats.primeraFecha && (
            <span className="text-[11px] text-zinc-400">
              {stats.totalDias} {stats.totalDias === 1 ? 'día' : 'días'} · Desde{' '}
              <strong className="text-zinc-200">{stats.primeraFecha}</strong> hasta{' '}
              <strong className="text-zinc-200">{stats.ultimaFecha}</strong>
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2.5">
            <div className="text-[11px] text-zinc-400">Promedio de Cajas por Día</div>
            <div className="mt-0.5 text-lg font-bold text-amber-300">
              {formatKg(stats.promedioCajasDia)} cajas/día
            </div>
            <div className="text-[11px] text-zinc-500">
              Total campaña: {stats.totalCajasAcumuladas} cajas ({stats.totalDias}{' '}
              {stats.totalDias === 1 ? 'día' : 'días'})
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2.5">
            <div className="text-[11px] text-zinc-400">Promedio de Kilos por Día</div>
            <div className="mt-0.5 text-lg font-bold text-emerald-300">
              {formatKg(stats.promedioMisKilosDia)} kg/día{' '}
              <span className="text-xs font-normal text-zinc-400">tuyos</span>
            </div>
            <div className="text-[11px] text-zinc-500">
              Equipo: {formatKg(stats.promedioEquipoKilosDia)} kg/día
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2.5">
            <div className="text-[11px] text-zinc-400">Promedio de Ganancia por Día</div>
            <div className="mt-0.5 text-lg font-bold text-sky-300">
              {formatCurrency(stats.promedioPagoDia)} / día
            </div>
            <div className="text-[11px] text-zinc-500">
              Total producido: {formatCurrency(stats.tuPagoTotal)} (a ${precioBase}/kg)
            </div>
          </div>
        </div>
      </div>

      {/* Control y Promedio de Pasajes (Mío vs. Referencia Colectivo) */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bus className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-semibold text-zinc-100">
              Control y Promedio de Pasajes (Mío vs. Referencia Colectivo)
            </span>
          </div>
          <span className="text-[11px] text-zinc-400">
            Reintegro 50% p/ encargada
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2.5">
            <div className="text-[11px] text-zinc-400">Mi Gasto Personal de Movilidad</div>
            <div className="mt-0.5 text-lg font-bold text-rose-300">
              {formatCurrency(stats.gastoColectivoTotal)}
            </div>
            <div className="text-[11px] text-zinc-500">
              Promedio: {formatCurrency(stats.promedioGastoMovilidadDia)}/día (cole, auto, nafta)
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2.5">
            <div className="text-[11px] text-zinc-400">Referencia General Colectivo</div>
            <div className="mt-0.5 text-lg font-bold text-zinc-100">
              {formatCurrency(stats.referenciaColeTotal)}{' '}
              <span className="text-xs font-normal text-zinc-400">
                ({formatCurrency(stats.promedioReferenciaColeDia)}/día)
              </span>
            </div>
            <div className="text-[11px] text-zinc-500">
              Cuadrilla (8): {formatCurrency(stats.referenciaColeCuadrilla)}
            </div>
            <div className="mt-0.5 text-[10px] text-zinc-500">
              {stats.tramoViejoDias}d × $2.800 ({formatCurrency(stats.tramoViejoTotal)})
              {stats.tramoNuevoDias > 0
                ? ` + ${stats.tramoNuevoDias}d × $3.000 (${formatCurrency(stats.tramoNuevoTotal)})`
                : ''}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5">
            <div className="text-[11px] text-emerald-300">Reintegro 50% de Pasaje</div>
            <div className="mt-0.5 text-lg font-bold text-emerald-300">
              {formatCurrency(stats.reintegro50Persona)}{' '}
              <span className="text-xs font-normal text-emerald-200/80">
                ({formatCurrency(stats.promedioReintegro50Dia)}/día)
              </span>
            </div>
            <div className="text-[11px] text-emerald-200/80">
              Cuadrilla (8): {formatCurrency(stats.reintegro50Cuadrilla)}
            </div>
          </div>
        </div>
      </div>

      {/* Desglose de Kilos por Tipo de Corte */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-sky-400" />
          <span className="text-sm font-semibold text-zinc-100">Kilos por Tipo de Corte</span>
        </div>

        {kilosPorCorte.length === 0 ? (
          <p className="mt-2 text-xs text-zinc-500">
            Aún no hay kilos registrados por corte (Bajera, Segundo corte, Tercer corte, etc.).
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {kilosPorCorte.map((c) => (
              <div
                key={c.corte}
                className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-sky-300">{c.corte}</span>
                  {c.promedioKgCaja > 0 && (
                    <span className="rounded bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
                      {formatKg(c.promedioKgCaja)} kg/caja
                    </span>
                  )}
                </div>
                <div className="mt-1 text-sm font-bold text-zinc-100">
                  {formatKg(c.misKilos)} kg{' '}
                  <span className="text-[10px] font-normal text-zinc-400">tuyos</span>
                </div>
                <div className="text-[11px] text-zinc-500">
                  Equipo: {formatKg(c.kilosEquipo)} kg
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Simulador rápido de precio para enero */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-semibold text-zinc-100">Simulador Precio Enero</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_PRECIOS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSimPrecio(p)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  simPrecio === p
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                ${p}
              </button>
            ))}
            <div className="flex items-center rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-0.5">
              <span className="text-xs text-zinc-400">$</span>
              <input
                type="number"
                min={1}
                value={simPrecio}
                onChange={(e) => setSimPrecio(Math.max(0, Number(e.target.value)))}
                className="w-12 bg-transparent text-right text-xs font-bold text-zinc-100 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2.5 text-xs">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <div>
              <span className="text-zinc-400">Total simulado: </span>
              <span className="text-base font-bold text-zinc-100">
                {formatCurrency(gananciaSimulada)}
              </span>
              {extraRetroactivo !== 0 && (
                <span
                  className={`ml-1.5 font-semibold ${
                    extraRetroactivo > 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  ({extraRetroactivo > 0 ? '+' : ''}
                  {formatCurrency(extraRetroactivo)} extra)
                </span>
              )}
            </div>
            {stats.totalAdelantos > 0 && (
              <span className="text-zinc-400">
                Saldo pendiente:{' '}
                <strong className="text-emerald-300">
                  {formatCurrency(saldoPendienteSimulado)}
                </strong>
              </span>
            )}
          </div>

          {simPrecio !== precioBase && (
            <button
              type="button"
              onClick={handleApplyPrecio}
              disabled={savingPrecio}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {savingPrecio ? 'Guardando...' : 'Fijar precio'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
