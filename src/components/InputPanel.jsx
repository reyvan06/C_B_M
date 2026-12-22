import { CONTAINERS, DEFAULT_INPUT } from '../lib/constants.js'
import { boxPalletSpec, pipePalletSpec } from '../lib/packing.js'

const inputClass = 'w-full rounded border border-slate-300 bg-white px-2 py-1 text-sm'

const Field = ({ label, children }) => (
  <label className="block text-xs font-medium text-slate-600">
    {label}
    <div className="mt-1">{children}</div>
  </label>
)

const NumberField = ({ label, value, onChange, placeholder }) => (
  <Field label={label}>
    <input type="number" min="0" className={inputClass} value={value ?? ''} placeholder={placeholder}
      onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
  </Field>
)

const Select = ({ label, value, onChange, options }) => (
  <Field label={label}>
    <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  </Field>
)

const Toggle = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2 text-sm">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
)

const Section = ({ title, color, children }) => (
  <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
    <h2 className="flex items-center gap-2 text-sm font-bold">
      <span className={`h-3 w-3 rounded-sm ${color}`} />{title}
    </h2>
    {children}
  </section>
)

export default function InputPanel({ input, onChange }) {
  const { box, pipe } = input
  const setBox = (patch) => onChange({ ...input, box: { ...box, ...patch } })
  const setPipe = (patch) => onChange({ ...input, pipe: { ...pipe, ...patch } })
  const boxSpec = boxPalletSpec(box)
  const pipeSpec = pipePalletSpec(pipe)

  return (
    <aside className="space-y-4">
      <Section title="Kontainer" color="bg-slate-500">
        <Select label="Jenis kontainer" value={input.container}
          onChange={(v) => onChange({ ...input, container: v })}
          options={Object.entries(CONTAINERS).map(([k, c]) => [k, `${c.label} (${c.length}×${c.width}×${c.height})`])} />
        <NumberField label="Batas tinggi muat (cm), kosong = tinggi dalam" value={input.heightLimit}
          placeholder={String(CONTAINERS[input.container].height)}
          onChange={(v) => onChange({ ...input, heightLimit: v })} />
      </Section>

      <Section title="Muatan Box" color="bg-blue-500">
        <NumberField label="Jumlah order (box)" value={box.qty} onChange={(v) => setBox({ qty: v })} />
        <Select label="Mode muat" value={box.mode} onChange={(v) => setBox({ mode: v })}
          options={[['pallet', 'Pallet (maks. 144 box)'], ['loose', 'Curah / Loose Load']]} />
        <div className="grid grid-cols-3 gap-2">
          <NumberField label="P (cm)" value={box.length} onChange={(v) => setBox({ length: v })} />
          <NumberField label="L (cm)" value={box.width} onChange={(v) => setBox({ width: v })} />
          <NumberField label="T (cm)" value={box.height} onChange={(v) => setBox({ height: v })} />
        </div>
        {box.mode === 'pallet' && (
          <>
            <div className="grid grid-cols-3 gap-2">
              <NumberField label="Pallet P" value={box.palletLength} onChange={(v) => setBox({ palletLength: v })} />
              <NumberField label="Pallet L" value={box.palletWidth} onChange={(v) => setBox({ palletWidth: v })} />
              <NumberField label="Kaki T" value={box.footHeight} onChange={(v) => setBox({ footHeight: v })} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <NumberField label="Box per P" value={box.perLength} onChange={(v) => setBox({ perLength: v })} />
              <NumberField label="Box per L" value={box.perWidth} onChange={(v) => setBox({ perWidth: v })} />
              <NumberField label="Tingkat" value={box.layers} onChange={(v) => setBox({ layers: v })} />
            </div>
            <p className="rounded bg-blue-50 p-2 text-xs">
              {boxSpec.capacity} box/pallet · tinggi {boxSpec.fullHeight} cm
            </p>
            <Toggle label="Boleh Ditumpuk (Stackable)" checked={box.stackable} onChange={(v) => setBox({ stackable: v })} />
          </>
        )}
      </Section>

      <Section title="Muatan Pipa" color="bg-orange-500">
        <NumberField label="Jumlah order (batang)" value={pipe.qty} onChange={(v) => setPipe({ qty: v })} />
        <Select label="Mode muat" value={pipe.mode} onChange={(v) => setPipe({ mode: v })}
          options={[['pallet', 'Pallet Kayu'], ['loose', 'Curah / Loose Pipe']]} />
        <NumberField label="Panjang pipa (cm)" value={pipe.length} onChange={(v) => setPipe({ length: v })} />
        <Select label="Tipe pipa" value={pipe.type} onChange={(v) => setPipe({ type: v })}
          options={[['160', 'Tipe 160 (Ø 16 cm)'], ['110', 'Tipe 110 (Ø 10 cm)'], ['custom', 'Custom']]} />
        {pipe.type === 'custom' && (
          <NumberField label="Diameter luar (cm)" value={pipe.customDiameter} onChange={(v) => setPipe({ customDiameter: v })} />
        )}
        {pipe.mode === 'pallet' && (
          <>
            <Select label="Susunan (samping × atas)" value={pipe.preset}
              onChange={(v) => setPipe(v === 'custom' ? { preset: v } : { preset: v, across: 5, up: v === '5x5' ? 5 : 4 })}
              options={[['5x5', '5 × 5 = 25 batang'], ['5x4', '5 × 4 = 20 batang'], ['custom', 'Input manual']]} />
            {pipe.preset === 'custom' && (
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="Ke samping" value={pipe.across} onChange={(v) => setPipe({ across: v })} />
                <NumberField label="Ke atas" value={pipe.up} onChange={(v) => setPipe({ up: v })} />
              </div>
            )}
            <p className="rounded bg-orange-50 p-2 text-xs">
              {pipeSpec.capacity} batang/pallet · {pipeSpec.length} × {pipeSpec.width} × {pipeSpec.fullHeight} cm
            </p>
            <Toggle label="Boleh Ditumpuk (Stackable)" checked={pipe.stackable} onChange={(v) => setPipe({ stackable: v })} />
          </>
        )}
      </Section>

      <button className="w-full rounded border border-slate-300 bg-white py-2 text-sm hover:bg-slate-50"
        onClick={() => onChange(DEFAULT_INPUT)}>Reset ke contoh awal</button>
    </aside>
  )
}
