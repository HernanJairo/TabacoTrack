import estadoActual from '../data/estadoActual.json';
import { DEFAULT_PRECIO_KG, round2 } from '../utils/calculations';

const LOCAL_KEYS = {
  version: 'tabacotrack_state_version',
  estufas: 'tabacotrack_estufas',
  jornadas: 'tabacotrack_jornadas',
  adelantos: 'tabacotrack_adelantos',
  cargas: 'tabacotrack_cargas',
  settings: 'tabacotrack_settings',
};

const localBus = new EventTarget();

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  localBus.dispatchEvent(new CustomEvent('change', { detail: { key } }));
}

function generateId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Sincroniza localStorage con src/data/estadoActual.json cuando cambia la versión (ej. tras git push + redeploy).
 */
export function ensureRepoVersionSync(force = false) {
  const storedVersion = localStorage.getItem(LOCAL_KEYS.version);
  const repoVersion = String(estadoActual.version || '1.0.0');

  if (force || storedVersion !== repoVersion) {
    localStorage.setItem(LOCAL_KEYS.version, repoVersion);
    localStorage.setItem(LOCAL_KEYS.estufas, JSON.stringify(estadoActual.estufas || []));
    localStorage.setItem(LOCAL_KEYS.jornadas, JSON.stringify(estadoActual.jornadas || []));
    localStorage.setItem(LOCAL_KEYS.adelantos, JSON.stringify(estadoActual.adelantos || []));
    localStorage.setItem(LOCAL_KEYS.cargas, JSON.stringify(estadoActual.cargas || []));
    localStorage.setItem(
      LOCAL_KEYS.settings,
      JSON.stringify(estadoActual.config || { precio_kg_actual: DEFAULT_PRECIO_KG })
    );
    localBus.dispatchEvent(new CustomEvent('change'));
  }
}

/**
 * Suscripción reactiva al estado local (sincronizado con estadoActual.json por versión).
 */
export function subscribeTabacoData({ onEstufas, onJornadas, onAdelantos, onCargas, onSettings }) {
  ensureRepoVersionSync(false);

  const emitAll = () => {
    const estufas = readLocal(LOCAL_KEYS.estufas, estadoActual.estufas || []);
    const jornadas = readLocal(LOCAL_KEYS.jornadas, estadoActual.jornadas || []).sort((a, b) =>
      (b.fecha || '').localeCompare(a.fecha || '')
    );
    const adelantos = readLocal(LOCAL_KEYS.adelantos, estadoActual.adelantos || []).sort((a, b) =>
      (b.fecha || '').localeCompare(a.fecha || '')
    );
    const cargas = readLocal(LOCAL_KEYS.cargas, estadoActual.cargas || []).sort((a, b) =>
      (b.fecha_carga || '').localeCompare(a.fecha_carga || '')
    );
    const settings = readLocal(
      LOCAL_KEYS.settings,
      estadoActual.config || { precio_kg_actual: DEFAULT_PRECIO_KG }
    );

    onEstufas(estufas);
    onJornadas(jornadas);
    onAdelantos(adelantos);
    onCargas?.(cargas);
    onSettings(settings);
  };

  emitAll();
  const handler = () => emitAll();
  localBus.addEventListener('change', handler);
  window.addEventListener('storage', handler);

  return () => {
    localBus.removeEventListener('change', handler);
    window.removeEventListener('storage', handler);
  };
}

/**
 * Genera el JSON completo listo para pegar en src/data/estadoActual.json y hacer git push.
 */
export function buildFullRepoJson({ estufas, jornadas, adelantos, cargas = [], precioKgActual }) {
  return {
    version: new Date().toISOString(),
    config: {
      precio_kg_actual: Number(precioKgActual) || DEFAULT_PRECIO_KG,
    },
    estufas,
    jornadas,
    adelantos,
    cargas,
  };
}

export async function applyQuickUpdate({
  isFullState = false,
  fullState = null,
  jornada,
  estufasDraft,
  adelantosDraft = [],
  precioKgNuevo,
  currentEstufas,
}) {
  if (isFullState && fullState) {
    writeLocal(LOCAL_KEYS.estufas, fullState.estufas || []);
    writeLocal(LOCAL_KEYS.jornadas, fullState.jornadas || []);
    writeLocal(LOCAL_KEYS.adelantos, fullState.adelantos || []);
    writeLocal(LOCAL_KEYS.cargas, fullState.cargas || []);
    if (fullState.precioKgNuevo && Number(fullState.precioKgNuevo) > 0) {
      const prevSettings = readLocal(LOCAL_KEYS.settings, {});
      writeLocal(LOCAL_KEYS.settings, {
        ...prevSettings,
        precio_kg_actual: Number(fullState.precioKgNuevo),
      });
    }
    return;
  }

  const now = new Date().toISOString();
  const updatedEstufasMap = new Map(currentEstufas.map((e) => [e.id, { ...e }]));
  const jornadaItems = [];

  for (const draft of estufasDraft || []) {
    const cajasHechas = Number(draft.cajas_hechas) || 0;
    const totalCajas = Number(draft.total_cajas_boleta) || 0;
    const totalKg = Number(draft.total_kg_boleta) || 0;
    const promedioKgCaja =
      Number(draft.promedio_kg_caja) || (totalCajas > 0 ? round2(totalKg / totalCajas) : 0);

    let target = draft.estufa_id ? updatedEstufasMap.get(draft.estufa_id) : null;
    if (!target) {
      target = Array.from(updatedEstufasMap.values()).find(
        (e) =>
          String(e.estufa_nro).trim() === String(draft.estufa_nro).trim() &&
          (!draft.nro_orden || !e.nro_orden || e.nro_orden === draft.nro_orden)
      );
    }

    if (target) {
      const nuevaAcumulada = Math.min(
        target.total_cajas_boleta || totalCajas,
        (Number(target.cajas_acumuladas) || 0) + cajasHechas
      );
      target.cajas_acumuladas = nuevaAcumulada;
      if (draft.nro_orden) target.nro_orden = draft.nro_orden;
      if (draft.corte) target.corte = draft.corte;
      if (draft.fecha_carga) target.fecha_carga = draft.fecha_carga;
      if (draft.fecha_entrega) target.fecha_entrega = draft.fecha_entrega;
      target.updatedAt = now;
      updatedEstufasMap.set(target.id, target);
    } else {
      const newId = `estufa-${String(draft.estufa_nro).trim()}-${Date.now().toString().slice(-4)}`;
      target = {
        id: newId,
        nro_orden: draft.nro_orden || '',
        estufa_nro: String(draft.estufa_nro).trim(),
        corte: draft.corte || 'Bajera',
        fecha_carga: draft.fecha_carga || jornada?.fecha || now.slice(0, 10),
        fecha_entrega: draft.fecha_entrega || '',
        total_cajas_boleta: totalCajas,
        total_kg_boleta: totalKg,
        promedio_kg_caja: promedioKgCaja,
        cajas_acumuladas: Math.min(totalCajas, cajasHechas),
        updatedAt: now,
      };
      updatedEstufasMap.set(target.id, target);
    }

    if (cajasHechas > 0) {
      jornadaItems.push({
        estufa_id: target.id,
        estufa_nro: target.estufa_nro,
        nro_orden: target.nro_orden,
        corte: target.corte || draft.corte || 'Sin especificar',
        cajas_hechas: cajasHechas,
        total_cajas_boleta: target.total_cajas_boleta,
        promedio_kg_caja: target.promedio_kg_caja,
        kilos_equipo_item: round2(cajasHechas * target.promedio_kg_caja),
        cajas_acumuladas_post: target.cajas_acumuladas,
      });
    }
  }

  const hasJornada = jornada && jornadaItems.length > 0;
  const jornadaId = generateId('jornada');
  const finalJornada = hasJornada
    ? {
        ...jornada,
        id: jornadaId,
        items: jornadaItems,
        createdAt: now,
      }
    : null;

  const newAdelantos = (adelantosDraft || []).map((a) => ({
    id: generateId('adelanto'),
    fecha: a.fecha || jornada?.fecha || now.slice(0, 10),
    descripcion: a.descripcion || (a.tipo === 'mercaderia' ? 'Ración / Mercadería' : 'Adelanto'),
    monto: Number(a.monto) || 0,
    tipo: a.tipo === 'mercaderia' ? 'mercaderia' : 'adelanto',
    createdAt: now,
  }));

  writeLocal(LOCAL_KEYS.estufas, Array.from(updatedEstufasMap.values()));

  if (finalJornada) {
    const prevJornadas = readLocal(LOCAL_KEYS.jornadas, []);
    writeLocal(LOCAL_KEYS.jornadas, [finalJornada, ...prevJornadas]);
  }
  if (newAdelantos.length > 0) {
    const prevAdelantos = readLocal(LOCAL_KEYS.adelantos, []);
    writeLocal(LOCAL_KEYS.adelantos, [...newAdelantos, ...prevAdelantos]);
  }
  if (precioKgNuevo && Number(precioKgNuevo) > 0) {
    const prevSettings = readLocal(LOCAL_KEYS.settings, {});
    writeLocal(LOCAL_KEYS.settings, {
      ...prevSettings,
      precio_kg_actual: Number(precioKgNuevo),
    });
  }
}

export async function addEstufaManual(estufa) {
  const now = new Date().toISOString();
  const id = generateId('estufa');
  const totalCajas = Number(estufa.total_cajas_boleta) || 0;
  const totalKg = Number(estufa.total_kg_boleta) || 0;
  const payload = {
    id,
    nro_orden: estufa.nro_orden || '',
    estufa_nro: String(estufa.estufa_nro || '').trim(),
    corte: estufa.corte || 'Bajera',
    fecha_carga: estufa.fecha_carga || now.slice(0, 10),
    fecha_entrega: estufa.fecha_entrega || '',
    total_cajas_boleta: totalCajas,
    total_kg_boleta: totalKg,
    promedio_kg_caja: totalCajas > 0 ? round2(totalKg / totalCajas) : 0,
    cajas_acumuladas: Number(estufa.cajas_acumuladas) || 0,
    updatedAt: now,
  };

  const prev = readLocal(LOCAL_KEYS.estufas, []);
  writeLocal(LOCAL_KEYS.estufas, [payload, ...prev]);
  return payload;
}

export async function updateEstufa(id, patch) {
  const now = new Date().toISOString();
  const totalCajas = Number(patch.total_cajas_boleta) || 0;
  const totalKg = Number(patch.total_kg_boleta) || 0;
  const cleanPatch = {
    ...patch,
    total_cajas_boleta: totalCajas,
    total_kg_boleta: totalKg,
    cajas_acumuladas: Math.max(0, Math.min(totalCajas || 999, Number(patch.cajas_acumuladas) || 0)),
    promedio_kg_caja: totalCajas > 0 ? round2(totalKg / totalCajas) : 0,
    updatedAt: now,
  };

  const prev = readLocal(LOCAL_KEYS.estufas, []);
  writeLocal(
    LOCAL_KEYS.estufas,
    prev.map((e) => (e.id === id ? { ...e, ...cleanPatch } : e))
  );
}

export async function deleteEstufa(id) {
  const prev = readLocal(LOCAL_KEYS.estufas, []);
  writeLocal(
    LOCAL_KEYS.estufas,
    prev.filter((e) => e.id !== id)
  );
}

export async function updateJornada(id, patch) {
  const prev = readLocal(LOCAL_KEYS.jornadas, []);
  writeLocal(
    LOCAL_KEYS.jornadas,
    prev.map((j) => (j.id === id ? { ...j, ...patch } : j))
  );
}

export async function deleteJornada(id) {
  const prev = readLocal(LOCAL_KEYS.jornadas, []);
  writeLocal(
    LOCAL_KEYS.jornadas,
    prev.filter((j) => j.id !== id)
  );
}

export async function addAdelanto(adelanto) {
  const id = generateId('adelanto');
  const payload = {
    id,
    fecha: adelanto.fecha || new Date().toISOString().slice(0, 10),
    descripcion: adelanto.descripcion || 'Adelanto',
    monto: Number(adelanto.monto) || 0,
    tipo: adelanto.tipo || 'adelanto',
    createdAt: new Date().toISOString(),
  };

  const prev = readLocal(LOCAL_KEYS.adelantos, []);
  writeLocal(LOCAL_KEYS.adelantos, [payload, ...prev]);
  return payload;
}

export async function deleteAdelanto(id) {
  const prev = readLocal(LOCAL_KEYS.adelantos, []);
  writeLocal(
    LOCAL_KEYS.adelantos,
    prev.filter((a) => a.id !== id)
  );
}

export async function addCarga(carga) {
  const id = generateId('carga');
  const hasReales =
    carga.kilos_reales_liquidacion !== null &&
    carga.kilos_reales_liquidacion !== undefined &&
    carga.kilos_reales_liquidacion !== '';
  const reales = hasReales ? Number(carga.kilos_reales_liquidacion) : null;
  const payload = {
    id,
    fecha_carga: carga.fecha_carga || new Date().toISOString().slice(0, 10),
    fecha_liquidacion: carga.fecha_liquidacion || '',
    corte: carga.corte || 'Bajera',
    kilos_boleta_galpon: Number(carga.kilos_boleta_galpon) || 0,
    kilos_reales_liquidacion: reales,
    estado: reales !== null ? 'Liquidada' : 'En tránsito / Esperando boleta',
  };

  const prev = readLocal(LOCAL_KEYS.cargas, []);
  writeLocal(LOCAL_KEYS.cargas, [payload, ...prev]);
  return payload;
}

export async function updateCarga(id, patch) {
  const hasReales =
    patch.kilos_reales_liquidacion !== null &&
    patch.kilos_reales_liquidacion !== undefined &&
    patch.kilos_reales_liquidacion !== '';
  const reales = hasReales ? Number(patch.kilos_reales_liquidacion) : null;
  const cleanPatch = {
    ...patch,
    kilos_boleta_galpon: Number(patch.kilos_boleta_galpon) || 0,
    kilos_reales_liquidacion: reales,
    estado: reales !== null ? 'Liquidada' : 'En tránsito / Esperando boleta',
  };

  const prev = readLocal(LOCAL_KEYS.cargas, []);
  writeLocal(
    LOCAL_KEYS.cargas,
    prev.map((c) => (c.id === id ? { ...c, ...cleanPatch } : c))
  );
}

export async function deleteCarga(id) {
  const prev = readLocal(LOCAL_KEYS.cargas, []);
  writeLocal(
    LOCAL_KEYS.cargas,
    prev.filter((c) => c.id !== id)
  );
}

export async function updatePrecioKg(precio) {
  const cleanPrecio = Math.max(0, Number(precio) || DEFAULT_PRECIO_KG);
  const prev = readLocal(LOCAL_KEYS.settings, {});
  writeLocal(LOCAL_KEYS.settings, { ...prev, precio_kg_actual: cleanPrecio });
}

export async function resetToRepoState() {
  ensureRepoVersionSync(true);
}
