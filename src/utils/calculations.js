export const DEFAULT_PRECIO_KG = 250;
export const DEFAULT_INTEGRANTES = 8;
export const DEFAULT_TRANSPORTE = 'Colectivo (Ida y vuelta)';
export const DEFAULT_TRANSPORTE_COSTO = 3000;

export const CORTE_OPTIONS = [
  'Bajera',
  '2° Corte',
  '3° Corte',
  'Corona',
];

export const TRANSPORTE_OPTIONS = [
  { id: 'Colectivo (Ida y vuelta)', label: 'Colectivo (Ida y vuelta)', costo: 3000 },
  { id: 'Colectivo (Solo ida)', label: 'Colectivo (Solo ida)', costo: 1500 },
  { id: 'Moto 110', label: 'Moto 110', costo: 2500 },
  { id: 'Sin gasto', label: 'Sin gasto', costo: 0 },
];

export function getColeReferenciaByDate(fecha) {
  if (fecha && fecha < '2026-12-11') return 2800;
  return 3000;
}

export function getTransporteCosto(transporte) {
  const normalized = String(transporte || '').toLowerCase();
  const found = TRANSPORTE_OPTIONS.find((opt) => opt.id.toLowerCase() === normalized);
  if (found) return found.costo;
  if (normalized.includes('solo ida')) return 1500;
  if (normalized.includes('colectivo')) return 3000;
  return DEFAULT_TRANSPORTE_COSTO;
}

/**
 * Calcula el estado de semáforo de una estufa según cajas_acumuladas vs total_cajas_boleta.
 */
export function getEstufaStatus(estufa) {
  const total = Number(estufa?.total_cajas_boleta) || 0;
  const acumuladas = Number(estufa?.cajas_acumuladas) || 0;
  const restantes = Math.max(0, total - acumuladas);
  const progressPct = total > 0 ? Math.min(100, Math.round((acumuladas / total) * 100)) : 0;

  if (total > 0 && acumuladas >= total) {
    return {
      status: 'VERDE',
      emoji: '🟢',
      label: 'Completada',
      detail: `${acumuladas}/${total} cajas`,
      restantes: 0,
      progressPct: 100,
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      dotClass: 'bg-emerald-400',
      barClass: 'bg-emerald-500',
    };
  }

  if (acumuladas > 0 && acumuladas < total) {
    return {
      status: 'AMARILLO',
      emoji: '🟡',
      label: 'Incompleta',
      detail: `Faltan ${restantes} cajas`,
      restantes,
      progressPct,
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      dotClass: 'bg-amber-400',
      barClass: 'bg-amber-400',
    };
  }

  return {
    status: 'ROJO',
    emoji: '🔴',
    label: 'Faltante / Pendiente',
    detail: `Sin empezar (0/${total})`,
    restantes: total,
    progressPct: 0,
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dotClass: 'bg-rose-500',
    barClass: 'bg-rose-500',
  };
}

export function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function formatCurrency(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatKg(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(num);
}

export function calculateJornadaTotals({
  items = [],
  integrantes_dia = DEFAULT_INTEGRANTES,
  transporte = DEFAULT_TRANSPORTE,
  gasto_viaje_override = null,
  precio_kg = DEFAULT_PRECIO_KG,
}) {
  const integrantes = Math.max(1, Number(integrantes_dia) || DEFAULT_INTEGRANTES);
  const total_cajas_dia = items.reduce((acc, item) => acc + (Number(item.cajas_hechas) || 0), 0);
  const kilos_equipo_dia = round2(
    items.reduce((acc, item) => {
      const prom = Number(item.promedio_kg_caja) || 0;
      const cajas = Number(item.cajas_hechas) || 0;
      return acc + cajas * prom;
    }, 0)
  );
  const mis_kilos_dia = round2(kilos_equipo_dia / integrantes);
  const gasto_viaje =
    gasto_viaje_override !== null && gasto_viaje_override !== undefined
      ? Number(gasto_viaje_override) || 0
      : getTransporteCosto(transporte);
  const ganancia_bruta_dia = Math.round(mis_kilos_dia * (Number(precio_kg) || DEFAULT_PRECIO_KG));

  return {
    total_cajas_dia,
    kilos_equipo_dia,
    mis_kilos_dia,
    gasto_viaje,
    ganancia_bruta_dia,
  };
}

/**
 * Agrupa kilos trabajados (equipo y propios) y promedio real kg/caja por cada tipo de corte.
 */
export function computeCorteStats({ estufas = [], jornadas = [] }) {
  const estufaCorteMap = new Map(
    estufas.map((e) => [String(e.estufa_nro).trim(), e.corte || 'Sin corte'])
  );
  const acc = new Map();

  // 1. Sumar totales de boletas por corte para calcular promedio real kg/caja
  for (const e of estufas) {
    if (Array.isArray(e.desglose_cortes) && e.desglose_cortes.length > 0) {
      for (const seg of e.desglose_cortes) {
        const corte = seg.corte || 'Sin corte';
        const prev = acc.get(corte) || {
          corte,
          kilosEquipo: 0,
          misKilos: 0,
          boletaKg: 0,
          boletaCajas: 0,
          promedioKgCaja: 0,
        };
        prev.boletaKg += Number(seg.kg) || 0;
        prev.boletaCajas += Number(seg.cajas) || 0;
        acc.set(corte, prev);
      }
      continue;
    }

    const corte = e.corte || 'Sin corte';
    const prev = acc.get(corte) || {
      corte,
      kilosEquipo: 0,
      misKilos: 0,
      boletaKg: 0,
      boletaCajas: 0,
      promedioKgCaja: 0,
    };
    prev.boletaKg += Number(e.total_kg_boleta) || 0;
    prev.boletaCajas += Number(e.total_cajas_boleta) || 0;
    acc.set(corte, prev);
  }

  // 2. Sumar kilos trabajados en jornadas por corte
  for (const j of jornadas) {
    const integrantes = Math.max(1, Number(j.integrantes_dia) || DEFAULT_INTEGRANTES);
    for (const item of j.items || []) {
      const corte =
        item.corte ||
        estufaCorteMap.get(String(item.estufa_nro).trim()) ||
        'Sin corte';
      const kgEquipo = Number(item.kilos_equipo_item) || 0;
      const misKg = kgEquipo / integrantes;

      const prev = acc.get(corte) || {
        corte,
        kilosEquipo: 0,
        misKilos: 0,
        boletaKg: 0,
        boletaCajas: 0,
        promedioKgCaja: 0,
      };
      prev.kilosEquipo = round2(prev.kilosEquipo + kgEquipo);
      prev.misKilos = round2(prev.misKilos + misKg);
      acc.set(corte, prev);
    }
  }

  return Array.from(acc.values())
    .map((entry) => ({
      ...entry,
      promedioKgCaja:
        entry.boletaCajas > 0 ? round2(entry.boletaKg / entry.boletaCajas) : 0,
    }))
    .filter((entry) => entry.kilosEquipo > 0 || entry.boletaCajas > 0);
}

/**
 * Calcula promedios generales diarios desde el primer día hasta el último día registrado.
 */
export function computeCampaignAverages({ jornadas = [], adelantos = [], precioKgActual }) {
  const totalDias = jornadas.length;
  const precioBase = Number(precioKgActual) || DEFAULT_PRECIO_KG;

  const fechasOrdenadas = jornadas
    .map((j) => j.fecha)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  const primeraFecha = fechasOrdenadas[0] || '';
  const ultimaFecha = fechasOrdenadas[fechasOrdenadas.length - 1] || '';

  const totalCajasAcumuladas = jornadas.reduce(
    (acc, j) => acc + (Number(j.total_cajas_dia) || 0),
    0
  );
  const misKilosAcumulados = round2(
    jornadas.reduce((acc, j) => acc + (Number(j.mis_kilos_dia) || 0), 0)
  );
  const kilosEquipoAcumulados = round2(
    jornadas.reduce((acc, j) => acc + (Number(j.kilos_equipo_dia) || 0), 0)
  );

  const tuPagoTotal = Math.round(misKilosAcumulados * precioBase);
  const gastoColectivoTotal = jornadas.reduce((acc, j) => acc + (Number(j.gasto_viaje) || 0), 0);
  const referenciaColeTotal = jornadas.reduce(
    (acc, j) => acc + (Number(j.tarifa_cole_ref) || getColeReferenciaByDate(j.fecha)),
    0
  );
  const referenciaColeCuadrilla = jornadas.reduce(
    (acc, j) =>
      acc +
      (Number(j.tarifa_cole_ref) || getColeReferenciaByDate(j.fecha)) *
        (Number(j.integrantes_dia) || DEFAULT_INTEGRANTES),
    0
  );
  let tramoViejoDias = 0;
  let tramoViejoTotal = 0;
  let tramoNuevoDias = 0;
  let tramoNuevoTotal = 0;
  for (const j of jornadas) {
    const tarifa = Number(j.tarifa_cole_ref) || getColeReferenciaByDate(j.fecha);
    if (tarifa <= 2800) {
      tramoViejoDias += 1;
      tramoViejoTotal += tarifa;
    } else {
      tramoNuevoDias += 1;
      tramoNuevoTotal += tarifa;
    }
  }
  const reintegro50Persona = Math.round(referenciaColeTotal * 0.5);
  const reintegro50Cuadrilla = Math.round(referenciaColeCuadrilla * 0.5);
  const totalAdelantos = adelantos.reduce((acc, a) => acc + (Number(a.monto) || 0), 0);
  const libreEnMano = tuPagoTotal - gastoColectivoTotal - totalAdelantos;
  const libreTransporteTotal = tuPagoTotal - gastoColectivoTotal;
  const libreConReintegro50 = libreEnMano + reintegro50Persona;

  return {
    totalDias,
    primeraFecha,
    ultimaFecha,
    totalCajasAcumuladas,
    misKilosAcumulados,
    kilosEquipoAcumulados,
    tuPagoTotal,
    gastoColectivoTotal,
    referenciaColeTotal,
    referenciaColeCuadrilla,
    tramoViejoDias,
    tramoViejoTotal,
    tramoNuevoDias,
    tramoNuevoTotal,
    reintegro50Persona,
    reintegro50Cuadrilla,
    totalAdelantos,
    libreEnMano,
    libreConReintegro50,
    promedioCajasDia: totalDias > 0 ? Math.round((totalCajasAcumuladas / totalDias) * 10) / 10 : 0,
    promedioMisKilosDia: totalDias > 0 ? round2(misKilosAcumulados / totalDias) : 0,
    promedioEquipoKilosDia: totalDias > 0 ? round2(kilosEquipoAcumulados / totalDias) : 0,
    promedioPagoDia: totalDias > 0 ? Math.round(tuPagoTotal / totalDias) : 0,
    promedioLibreTransporteDia: totalDias > 0 ? Math.round(libreTransporteTotal / totalDias) : 0,
    promedioLibreDia: totalDias > 0 ? Math.round(libreEnMano / totalDias) : 0,
    promedioGastoMovilidadDia: totalDias > 0 ? Math.round(gastoColectivoTotal / totalDias) : 0,
    promedioReferenciaColeDia: totalDias > 0 ? Math.round(referenciaColeTotal / totalDias) : 0,
    promedioReintegro50Dia: totalDias > 0 ? Math.round(reintegro50Persona / totalDias) : 0,
  };
}
