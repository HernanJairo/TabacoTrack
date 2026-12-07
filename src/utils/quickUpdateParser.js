import {
  calculateJornadaTotals,
  DEFAULT_INTEGRANTES,
  DEFAULT_PRECIO_KG,
  DEFAULT_TRANSPORTE,
  getEstufaStatus,
  round2,
} from './calculations';

export const EXAMPLE_JSON = `{
  "fecha": "${new Date().toISOString().slice(0, 10)}",
  "etiqueta_dia": "Lunes",
  "integrantes_dia": 8,
  "transporte": "Colectivo (Ida y vuelta)",
  "gasto_viaje": 2800,
  "estufas": [
    {
      "estufa_nro": "8",
      "nro_orden": "00000134",
      "corte": "Bajera",
      "fecha_carga": "2026-12-02",
      "fecha_entrega": "2026-12-06",
      "total_cajas": 28,
      "total_kg": 1084,
      "cajas_hechas": 14
    }
  ],
  "notas": "Primer día real en Estufa 8 (Bajera)"
}`;

export function buildCurrentStateSnapshot({ estufas, jornadas, adelantos, precioKgActual }) {
  const misKilos = round2(jornadas.reduce((acc, j) => acc + (Number(j.mis_kilos_dia) || 0), 0));
  const gastoViajes = jornadas.reduce((acc, j) => acc + (Number(j.gasto_viaje) || 0), 0);
  const totalAdelantos = adelantos.reduce((acc, a) => acc + (Number(a.monto) || 0), 0);

  return {
    resumen: {
      mis_kilos_acumulados: misKilos,
      precio_kg_actual: precioKgActual || DEFAULT_PRECIO_KG,
      tu_pago: Math.round(misKilos * (precioKgActual || DEFAULT_PRECIO_KG)),
      gasto_viajes: gastoViajes,
      total_adelantos: totalAdelantos,
      libre_en_mano:
        Math.round(misKilos * (precioKgActual || DEFAULT_PRECIO_KG)) -
        gastoViajes -
        totalAdelantos,
    },
    estufas_abiertas: estufas
      .filter((e) => getEstufaStatus(e).status !== 'VERDE')
      .map((e) => ({
        estufa_nro: e.estufa_nro,
        nro_orden: e.nro_orden || '',
        corte: e.corte || '',
        fecha_carga: e.fecha_carga || '',
        fecha_entrega: e.fecha_entrega || '',
        cajas_acumuladas: e.cajas_acumuladas,
        total_cajas_boleta: e.total_cajas_boleta,
        cajas_restantes: Math.max(0, (e.total_cajas_boleta || 0) - (e.cajas_acumuladas || 0)),
        total_kg_boleta: e.total_kg_boleta,
        promedio_kg_caja: e.promedio_kg_caja,
      })),
  };
}

/**
 * Parsea el JSON pegado por el usuario (soporta bloques ```json ... ```):
 * - Modo estado completo / bloque con `estufas` y `jornadas`
 * - Modo actualización diaria incremental
 */
export function parseQuickUpdateJson(rawText, currentEstufas, precioKgActual) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Pegá un bloque JSON para ver la vista previa.' };
  }

  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let data;
  try {
    data = JSON.parse(cleaned);
  } catch {
    return {
      ok: false,
      error: 'El texto no es un JSON válido. Revisá comillas, llaves o usá "Pegar ejemplo".',
    };
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'El JSON debe ser un objeto { ... }.' };
  }

  // Modo 1: Estado completo o bloque con `estufas` + `jornadas`
  const isFullStateBlock =
    Array.isArray(data.jornadas) ||
    (data.config && Array.isArray(data.estufas));

  if (isFullStateBlock) {
    const estufasList = Array.isArray(data.estufas) ? data.estufas : [];
    const jornadasList = Array.isArray(data.jornadas) ? data.jornadas : [];
    const adelantosList = Array.isArray(data.adelantos) ? data.adelantos : [];
    const cargasList = Array.isArray(data.cargas) ? data.cargas : [];
    const precioCfg =
      data.config?.precio_kg_actual || data.precio_kg_actual || data.precio_kg || null;

    return {
      ok: true,
      isFullState: true,
      fullState: {
        estufas: estufasList,
        jornadas: jornadasList,
        adelantos: adelantosList,
        cargas: cargasList,
        precioKgNuevo: precioCfg ? Number(precioCfg) : null,
      },
      preview: {
        isFullState: true,
        estufasCount: estufasList.length,
        jornadasCount: jornadasList.length,
        adelantosCount: adelantosList.length,
        cargasCount: cargasList.length,
        precioKgNuevo: precioCfg ? Number(precioCfg) : null,
        estufas: [],
        jornada: null,
        adelantos: [],
      },
    };
  }

  // Modo 2: Actualización diaria incremental
  const rawEstufas = Array.isArray(data.estufas)
    ? data.estufas
    : Array.isArray(data.items)
      ? data.items
      : [];

  const estufasMap = new Map(currentEstufas.map((e) => [String(e.estufa_nro).trim(), e]));

  const estufasDraft = [];
  const estufasPreview = [];

  for (const rawItem of rawEstufas) {
    const estufaNro = String(rawItem.estufa_nro ?? rawItem.estufa ?? '').trim();
    if (!estufaNro) continue;

    const existing = estufasMap.get(estufaNro);
    const cajasHechas = Number(rawItem.cajas_hechas ?? rawItem.cajas ?? 0) || 0;
    const totalCajas =
      Number(rawItem.total_cajas_boleta ?? rawItem.total_cajas ?? existing?.total_cajas_boleta) ||
      0;
    const totalKg =
      Number(rawItem.total_kg_boleta ?? rawItem.total_kg ?? existing?.total_kg_boleta) || 0;
    const promedio =
      Number(rawItem.promedio_kg_caja) ||
      existing?.promedio_kg_caja ||
      (totalCajas > 0 ? round2(totalKg / totalCajas) : 0);

    const corte = String(rawItem.corte ?? existing?.corte ?? 'Bajera').trim();
    const fechaCarga = rawItem.fecha_carga || existing?.fecha_carga || '';
    const fechaEntrega =
      rawItem.fecha_entrega || rawItem.fecha_descarga || existing?.fecha_entrega || '';

    const prevAcum = Number(existing?.cajas_acumuladas) || 0;
    const nextAcum =
      totalCajas > 0 ? Math.min(totalCajas, prevAcum + cajasHechas) : prevAcum + cajasHechas;

    const nextStatus = getEstufaStatus({
      total_cajas_boleta: totalCajas,
      cajas_acumuladas: nextAcum,
    });

    estufasDraft.push({
      estufa_id: existing?.id || '',
      estufa_nro: estufaNro,
      nro_orden: String(rawItem.nro_orden ?? existing?.nro_orden ?? ''),
      corte,
      fecha_carga: fechaCarga,
      fecha_entrega: fechaEntrega,
      total_cajas_boleta: totalCajas,
      total_kg_boleta: totalKg,
      promedio_kg_caja: promedio,
      cajas_hechas: cajasHechas,
    });

    estufasPreview.push({
      estufa_nro: estufaNro,
      corte,
      esNueva: !existing,
      cajasHechas,
      nextAcum,
      totalCajas,
      status: nextStatus,
    });
  }

  const rawAdelantos = Array.isArray(data.adelantos)
    ? data.adelantos
    : data.adelanto
      ? [data.adelanto]
      : [];

  const adelantosDraft = rawAdelantos
    .filter((a) => Number(a?.monto) > 0)
    .map((a) => ({
      fecha: a.fecha || data.fecha || new Date().toISOString().slice(0, 10),
      descripcion: a.descripcion || (a.tipo === 'mercaderia' ? 'Ración / Mercadería' : 'Adelanto'),
      monto: Number(a.monto) || 0,
      tipo: a.tipo === 'mercaderia' ? 'mercaderia' : 'adelanto',
    }));

  const precioKgNuevo =
    data.precio_kg_actual || data.precio_kg
      ? Number(data.precio_kg_actual || data.precio_kg)
      : null;

  if (estufasDraft.length === 0 && adelantosDraft.length === 0 && !precioKgNuevo) {
    return {
      ok: false,
      error: 'No se encontraron estufas, jornadas, adelantos ni precio para actualizar en el JSON.',
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  const weekday = new Intl.DateTimeFormat('es-AR', { weekday: 'long' }).format(new Date());
  const defaultDay = weekday.charAt(0).toUpperCase() + weekday.slice(1);

  const integrantes = Number(data.integrantes_dia ?? data.integrantes) || DEFAULT_INTEGRANTES;
  const transporte = data.transporte || DEFAULT_TRANSPORTE;
  const precioAplicado = precioKgNuevo || precioKgActual || DEFAULT_PRECIO_KG;

  const totals = calculateJornadaTotals({
    items: estufasDraft,
    integrantes_dia: integrantes,
    transporte,
    gasto_viaje_override: data.gasto_viaje,
    precio_kg: precioAplicado,
  });

  const kilosEquipo =
    data.kilos_equipo_dia !== undefined ? Number(data.kilos_equipo_dia) : totals.kilos_equipo_dia;
  const misKilos =
    data.mis_kilos_dia !== undefined
      ? Number(data.mis_kilos_dia)
      : round2(kilosEquipo / integrantes);

  const jornada = estufasDraft.some((e) => e.cajas_hechas > 0)
    ? {
        fecha: data.fecha || today,
        etiqueta_dia: data.etiqueta_dia || data.dia || defaultDay,
        integrantes_dia: integrantes,
        transporte,
        gasto_viaje: totals.gasto_viaje,
        precio_kg_aplicado: precioAplicado,
        total_cajas_dia: totals.total_cajas_dia,
        kilos_equipo_dia: kilosEquipo,
        mis_kilos_dia: misKilos,
        ganancia_bruta_dia: Math.round(misKilos * precioAplicado),
        notas: data.notas || '',
      }
    : null;

  return {
    ok: true,
    isFullState: false,
    jornada,
    estufasDraft,
    adelantosDraft,
    precioKgNuevo,
    preview: {
      isFullState: false,
      estufas: estufasPreview,
      jornada,
      adelantos: adelantosDraft,
      precioKgNuevo,
    },
  };
}
