import { useState } from 'react';
import { Receipt, Plus, Trash2 } from 'lucide-react';
import { formatCurrency } from '../utils/calculations';

export default function AdelantosSection({ adelantos, onAddAdelanto, onDeleteAdelanto }) {
  const [descripcion, setDescripcion] = useState('');
  const [monto, setMonto] = useState('');
  const [tipo, setTipo] = useState('adelanto');
  const [saving, setSaving] = useState(false);

  const totalAdelantos = adelantos.reduce((acc, a) => acc + (Number(a.monto) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!monto || Number(monto) <= 0) return;
    setSaving(true);
    try {
      await onAddAdelanto({
        fecha: new Date().toISOString().slice(0, 10),
        descripcion:
          descripcion.trim() || (tipo === 'mercaderia' ? 'Ración / Mercadería' : 'Adelanto efectivo'),
        monto: Number(monto),
        tipo,
      });
      setDescripcion('');
      setMonto('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-rose-400" />
          <h2 className="text-base font-semibold text-zinc-100">Adelantos y Raciones</h2>
        </div>
        <span className="text-xs font-semibold text-rose-300">
          Total descontado: -{formatCurrency(totalAdelantos)}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-200 focus:border-emerald-500 focus:outline-none sm:col-span-3"
        >
          <option value="adelanto">Adelanto ($)</option>
          <option value="mercaderia">Ración / Mercadería</option>
        </select>

        <input
          type="text"
          placeholder="Detalle (ej: Pollo, yerba, efectivo)"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none sm:col-span-5"
        />

        <input
          type="number"
          min="1"
          placeholder="Monto $"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          required
          className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none sm:col-span-2"
        />

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-100 px-3 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50 sm:col-span-2"
        >
          <Plus className="h-4 w-4" />
          Anotar
        </button>
      </form>

      {adelantos.length > 0 && (
        <ul className="mt-3 divide-y divide-zinc-800/70">
          {adelantos.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                      item.tipo === 'mercaderia'
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {item.tipo === 'mercaderia' ? 'Ración' : 'Adelanto'}
                  </span>
                  <span className="truncate font-medium text-zinc-200">
                    {item.descripcion || item.concepto}
                  </span>
                </div>
                <span className="text-[11px] text-zinc-500">{item.fecha}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-semibold text-rose-300">-{formatCurrency(item.monto)}</span>
                <button
                  type="button"
                  onClick={() => onDeleteAdelanto(item.id)}
                  className="rounded-lg p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-rose-400"
                  title="Eliminar"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
