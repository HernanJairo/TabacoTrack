import { useState, useEffect, useMemo } from 'react';
import { Scale, Wallet, TrendingUp, Check, Layers } from 'lucide-react';
import {
  DEFAULT_INTEGRANTES,
  DEFAULT_PRECIO_KG,
  formatCurrency,
  formatKg,
  round2,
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

  const misKilosAcumulados = round2(
    jornadas.reduce((acc, j) => acc + (Number(j.mis_kilos_dia) || 0), 0)
  );
  const promedioKgDia = jornadas.length > 0 ? round2(misKilosAcumulados / jornadas.length) : 0;

  const precioBase = Number(precioKgActual) || DEFAULT_PRECIO_KG;
  const tuPagoTotal = Math.round(misKilosAcumulados * precioBase);
  const gastoColectivoTotal = jornadas.reduce((acc, j) => acc + (Number(j.gasto_viaje) || 0), 0);
  const totalAdelantos = adelantos.reduce((acc, a) => acc + (Number(a.monto) || 0), 0);
  const libreEnMano = tuPagoTotal - gastoColectivoTotal - totalAdelantos;

  const gananciaSimulada = Math.round(misKilosAcumulados * simPrecio);
  const extraRetroactivo = gananciaSimulada - tuPagoTotal;

  // Desglose de kilos por tipo de corte (Bajera, Segundo corte, Tercer corte, etc.)
  const kilosPorCorte = useMemo(() => {
    const estufaCorteMap = new Map(
      estufas.map((e) => [String(e.estufa_nro).trim(), e.corte || 'Sin corte'])
    );
    const acc = new Map();

    for (const j of jornadas) {
      const integrantes = Math.max(1, Number(j.integrantes_dia) || DEFAULT_INTEGRANTES);
      for (const item of j.items || []) {
        const corte =
          item.corte ||
          estufaCorteMap.get(String(item.estufa_nro).trim()) ||
          'Sin corte';
        const kgEquipo = Number(item.kilos_equipo_item) || 0;
        const misKg = kgEquipo / integrantes;

        const prev = acc.get(corte) || { corte, kilosEquipo: 0, misKilos: 0 };
        prev.kilosEquipo = round2(prev.kilosEquipo + kgEquipo);
        prev.misKilos = round2(prev.misKilos + misKg);
        acc.set(corte, prev);
      }
    }

    return Array.from(acc.values());
  }, [jornadas, estufas]);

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
          1. Resumen Acumulado
        </h2>
        <span className="text-xs text-zinc-500">Precio base: ${precioBase}/kg</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Mis Kilos */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Mis Kilos Acumulados</span>
            <Scale className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-zinc-50">
            {formatKg(misKilosAcumulados)} kg
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Promedio:{' '}
            <span className="font-semibold text-zinc-200">{formatKg(promedioKgDia)} kg/día</span> ·{' '}
            {jornadas.length} {jornadas.length === 1 ? 'jornada' : 'jornadas'}
          </p>
        </div>

        {/* Libre en Mano */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Libre en Mano</span>
            <Wallet className="h-4 w-4 text-sky-400" />
          </div>
          <div
            className={`mt-1.5 text-2xl font-bold ${
              libreEnMano >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatCurrency(libreEnMano)}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-zinc-400">
            <span>
              Tu Pago (${precioBase}/kg):{' '}
              <strong className="text-zinc-200">{formatCurrency(tuPagoTotal)}</strong>
            </span>
            <span>Gasto Colectivo: -{formatCurrency(gastoColectivoTotal)}</span>
            <span>Adelantos: -{formatCurrency(totalAdelantos)}</span>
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
                <div className="text-[11px] font-semibold text-sky-300">{c.corte}</div>
                <div className="mt-0.5 text-sm font-bold text-zinc-100">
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
          <div className="flex items-baseline gap-2">
            <span className="text-zinc-400">Total simulado:</span>
            <span className="text-base font-bold text-zinc-100">
              {formatCurrency(gananciaSimulada)}
            </span>
            {extraRetroactivo !== 0 && (
              <span
                className={`font-semibold ${
                  extraRetroactivo > 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                ({extraRetroactivo > 0 ? '+' : ''}
                {formatCurrency(extraRetroactivo)} extra retroactivo)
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
