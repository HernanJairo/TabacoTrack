import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  writeBatch,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';
import { DEFAULT_PRECIO_KG, round2 } from '../utils/calculations';
import { buildInitialSeedData } from './seedData';

const LOCAL_KEYS = {
  estufas: 'tabacotrack_estufas',
  jornadas: 'tabacotrack_jornadas',
  adelantos: 'tabacotrack_adelantos',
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
 * Suscripción en tiempo real a estufas, jornadas, adelantos y configuración.
 */
export function subscribeTabacoData({ onEstufas, onJornadas, onAdelantos, onSettings, onError }) {
  if (isFirebaseConfigured && db) {
    const unsubs = [];

    unsubs.push(
      onSnapshot(
        collection(db, 'estufas'),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
          onEstufas(list);
        },
        (err) => onError?.(err)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'jornadas'), orderBy('fecha', 'desc')),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          onJornadas(list);
        },
        (err) => onError?.(err)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'adelantos'), orderBy('fecha', 'desc')),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          onAdelantos(list);
        },
        (err) => onError?.(err)
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'general'),
        (snap) => {
          if (snap.exists()) {
            onSettings(snap.data());
          } else {
            onSettings({ precio_kg_actual: DEFAULT_PRECIO_KG });
          }
        },
        (err) => onError?.(err)
      )
    );

    return () => unsubs.forEach((u) => u());
  }

  // Fallback local reactivo
  const emitAll = () => {
    const estufas = readLocal(LOCAL_KEYS.estufas, []);
    const jornadas = readLocal(LOCAL_KEYS.jornadas, []).sort((a, b) =>
      (b.fecha || '').localeCompare(a.fecha || '')
    );
    const adelantos = readLocal(LOCAL_KEYS.adelantos, []).sort((a, b) =>
      (b.fecha || '').localeCompare(a.fecha || '')
    );
    const settings = readLocal(LOCAL_KEYS.settings, { precio_kg_actual: DEFAULT_PRECIO_KG });
    onEstufas(estufas);
    onJornadas(jornadas);
    onAdelantos(adelantos);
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
 * Aplica una actualización rápida pegada en JSON (jornada + estufas + adelantos + precio opcional).
 */
export async function applyQuickUpdate({ jornada, estufasDraft, adelantosDraft = [], precioKgNuevo, currentEstufas }) {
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
      if (draft.fecha_carga) target.fecha_carga = draft.fecha_carga;
      if (draft.fecha_descarga) target.fecha_descarga = draft.fecha_descarga;
      target.updatedAt = now;
      updatedEstufasMap.set(target.id, target);
    } else {
      const newId = `estufa-${String(draft.estufa_nro).trim()}-${Date.now().toString().slice(-4)}`;
      target = {
        id: newId,
        nro_orden: draft.nro_orden || '',
        estufa_nro: String(draft.estufa_nro).trim(),
        fecha_carga: draft.fecha_carga || jornada?.fecha || now.slice(0, 10),
        fecha_descarga: draft.fecha_descarga || '',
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

  if (isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    for (const estufaObj of updatedEstufasMap.values()) {
      batch.set(doc(db, 'estufas', estufaObj.id), estufaObj, { merge: true });
    }
    if (finalJornada) {
      batch.set(doc(db, 'jornadas', jornadaId), finalJornada);
    }
    for (const ad of newAdelantos) {
      batch.set(doc(db, 'adelantos', ad.id), ad);
    }
    if (precioKgNuevo && Number(precioKgNuevo) > 0) {
      batch.set(
        doc(db, 'settings', 'general'),
        { precio_kg_actual: Number(precioKgNuevo) },
        { merge: true }
      );
    }
    await batch.commit();
  } else {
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
    fecha_carga: estufa.fecha_carga || now.slice(0, 10),
    fecha_descarga: estufa.fecha_descarga || '',
    total_cajas_boleta: totalCajas,
    total_kg_boleta: totalKg,
    promedio_kg_caja: totalCajas > 0 ? round2(totalKg / totalCajas) : 0,
    cajas_acumuladas: Number(estufa.cajas_acumuladas) || 0,
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'estufas', id), payload);
  } else {
    const prev = readLocal(LOCAL_KEYS.estufas, []);
    writeLocal(LOCAL_KEYS.estufas, [payload, ...prev]);
  }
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

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'estufas', id), cleanPatch, { merge: true });
  } else {
    const prev = readLocal(LOCAL_KEYS.estufas, []);
    writeLocal(
      LOCAL_KEYS.estufas,
      prev.map((e) => (e.id === id ? { ...e, ...cleanPatch } : e))
    );
  }
}

export async function deleteEstufa(id) {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'estufas', id));
  } else {
    const prev = readLocal(LOCAL_KEYS.estufas, []);
    writeLocal(
      LOCAL_KEYS.estufas,
      prev.filter((e) => e.id !== id)
    );
  }
}

export async function updateJornada(id, patch) {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'jornadas', id), patch, { merge: true });
  } else {
    const prev = readLocal(LOCAL_KEYS.jornadas, []);
    writeLocal(
      LOCAL_KEYS.jornadas,
      prev.map((j) => (j.id === id ? { ...j, ...patch } : j))
    );
  }
}

export async function deleteJornada(id) {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'jornadas', id));
  } else {
    const prev = readLocal(LOCAL_KEYS.jornadas, []);
    writeLocal(
      LOCAL_KEYS.jornadas,
      prev.filter((j) => j.id !== id)
    );
  }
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

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'adelantos', id), payload);
  } else {
    const prev = readLocal(LOCAL_KEYS.adelantos, []);
    writeLocal(LOCAL_KEYS.adelantos, [payload, ...prev]);
  }
  return payload;
}

export async function deleteAdelanto(id) {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'adelantos', id));
  } else {
    const prev = readLocal(LOCAL_KEYS.adelantos, []);
    writeLocal(
      LOCAL_KEYS.adelantos,
      prev.filter((a) => a.id !== id)
    );
  }
}

export async function updatePrecioKg(precio) {
  const cleanPrecio = Math.max(0, Number(precio) || DEFAULT_PRECIO_KG);
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'settings', 'general'), { precio_kg_actual: cleanPrecio }, { merge: true });
  } else {
    const prev = readLocal(LOCAL_KEYS.settings, {});
    writeLocal(LOCAL_KEYS.settings, { ...prev, precio_kg_actual: cleanPrecio });
  }
}

export async function loadInitialSeed() {
  const { estufas, jornadas } = buildInitialSeedData();

  if (isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    for (const estufa of estufas) {
      batch.set(doc(db, 'estufas', estufa.id), estufa, { merge: true });
    }
    for (const jornada of jornadas) {
      batch.set(doc(db, 'jornadas', jornada.id), jornada, { merge: true });
    }
    batch.set(
      doc(db, 'settings', 'general'),
      { precio_kg_actual: DEFAULT_PRECIO_KG },
      { merge: true }
    );
    await batch.commit();
  } else {
    const existingEstufas = readLocal(LOCAL_KEYS.estufas, []);
    const existingJornadas = readLocal(LOCAL_KEYS.jornadas, []);

    const estufaMap = new Map(existingEstufas.map((e) => [e.id, e]));
    estufas.forEach((e) => estufaMap.set(e.id, e));

    const jornadaMap = new Map(existingJornadas.map((j) => [j.id, j]));
    jornadas.forEach((j) => jornadaMap.set(j.id, j));

    writeLocal(LOCAL_KEYS.estufas, Array.from(estufaMap.values()));
    writeLocal(LOCAL_KEYS.jornadas, Array.from(jornadaMap.values()));
    writeLocal(LOCAL_KEYS.settings, { precio_kg_actual: DEFAULT_PRECIO_KG });
  }
}
