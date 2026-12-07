import { useState, useEffect } from 'react';
import Header from './components/Header';
import DashboardCards from './components/DashboardCards';
import EstufasSection from './components/EstufasSection';
import AdelantosSection from './components/AdelantosSection';
import JornadasHistory from './components/JornadasHistory';
import CargasMermaSection from './components/CargasMermaSection';
import PegarActualizacionModal from './components/PegarActualizacionModal';
import {
  addAdelanto,
  addCarga,
  addEstufaManual,
  applyQuickUpdate,
  buildFullRepoJson,
  deleteAdelanto,
  deleteCarga,
  deleteEstufa,
  deleteJornada,
  resetToRepoState,
  subscribeTabacoData,
  updateCarga,
  updateEstufa,
  updateJornada,
  updatePrecioKg,
} from './services/storageService';
import { DEFAULT_PRECIO_KG } from './utils/calculations';
import { buildCurrentStateSnapshot } from './utils/quickUpdateParser';

export default function App() {
  const [estufas, setEstufas] = useState([]);
  const [jornadas, setJornadas] = useState([]);
  const [adelantos, setAdelantos] = useState([]);
  const [cargas, setCargas] = useState([]);
  const [precioKgActual, setPrecioKgActual] = useState(DEFAULT_PRECIO_KG);
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedState, setCopiedState] = useState(false);
  const [copiedGithubJson, setCopiedGithubJson] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const unsubscribe = subscribeTabacoData({
      onEstufas: setEstufas,
      onJornadas: setJornadas,
      onAdelantos: setAdelantos,
      onCargas: setCargas,
      onSettings: (settings) => {
        if (settings?.precio_kg_actual) {
          setPrecioKgActual(Number(settings.precio_kg_actual));
        }
      },
    });
    return () => unsubscribe();
  }, []);

  const handleCopyState = async () => {
    const snapshot = buildCurrentStateSnapshot({
      estufas,
      jornadas,
      adelantos,
      precioKgActual,
    });
    try {
      await navigator.clipboard.writeText(JSON.stringify(snapshot, null, 2));
      setCopiedState(true);
      setTimeout(() => setCopiedState(false), 2000);
    } catch {
      setErrorMsg('No se pudo copiar al portapapeles.');
    }
  };

  const handleCopyGithubJson = async () => {
    const fullState = buildFullRepoJson({
      estufas,
      jornadas,
      adelantos,
      cargas,
      precioKgActual,
    });
    try {
      await navigator.clipboard.writeText(JSON.stringify(fullState, null, 2));
      setCopiedGithubJson(true);
      setTimeout(() => setCopiedGithubJson(false), 2500);
    } catch {
      setErrorMsg('No se pudo copiar el JSON al portapapeles.');
    }
  };

  const handleApplyUpdate = async ({
    isFullState,
    fullState,
    jornada,
    estufasDraft,
    adelantosDraft,
    precioKgNuevo,
  }) => {
    await applyQuickUpdate({
      isFullState,
      fullState,
      jornada,
      estufasDraft,
      adelantosDraft,
      precioKgNuevo,
      currentEstufas: estufas,
    });
  };

  return (
    <div className="min-h-screen bg-zinc-950 pb-20 text-zinc-100">
      <Header
        onOpenQuickUpdate={() => setModalOpen(true)}
        onCopyGithubJson={handleCopyGithubJson}
        copiedGithubJson={copiedGithubJson}
        onResetRepo={resetToRepoState}
      />

      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-5">
        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <DashboardCards
          estufas={estufas}
          jornadas={jornadas}
          adelantos={adelantos}
          precioKgActual={precioKgActual}
          onSavePrecioKg={updatePrecioKg}
        />

        <EstufasSection
          estufas={estufas}
          onAddEstufa={addEstufaManual}
          onUpdateEstufa={updateEstufa}
          onDeleteEstufa={deleteEstufa}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <JornadasHistory
              jornadas={jornadas}
              estufas={estufas}
              precioKgActual={precioKgActual}
              onUpdateJornada={updateJornada}
              onDeleteJornada={deleteJornada}
            />
          </div>
          <div className="lg:col-span-5">
            <AdelantosSection
              adelantos={adelantos}
              onAddAdelanto={addAdelanto}
              onDeleteAdelanto={deleteAdelanto}
            />
          </div>
        </div>

        <CargasMermaSection
          cargas={cargas}
          precioKgActual={precioKgActual}
          onAddCarga={addCarga}
          onUpdateCarga={updateCarga}
          onDeleteCarga={deleteCarga}
        />
      </main>

      <PegarActualizacionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        estufas={estufas}
        precioKgActual={precioKgActual}
        onApplyUpdate={handleApplyUpdate}
        onCopyState={handleCopyState}
        copiedState={copiedState}
      />
    </div>
  );
}
