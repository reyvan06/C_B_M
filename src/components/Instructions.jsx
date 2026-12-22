import { buildInstructions } from '../lib/instructions.js'

export default function Instructions({ result }) {
  const steps = buildInstructions(result)
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-2 text-sm font-bold">Panduan Mekanisme Muat (Operator Forklift)</h2>
      {steps.length ? (
        <ol className="list-decimal space-y-1 pl-5 text-sm">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      ) : (
        <p className="text-sm text-slate-500">Isi jumlah order untuk melihat instruksi.</p>
      )}
      <p className="mt-3 text-xs text-slate-500">
        Simulasi ini hanya menghitung dimensi. Berat muatan (payload), titik berat, dan tinggi bukaan pintu
        aktual (umumnya lebih rendah dari tinggi dalam) harus dicek sebelum stuffing.
      </p>
    </section>
  )
}
