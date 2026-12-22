import { CONTAINERS, DEFAULT_INPUT } from '../lib/constants.js'
import { boxPalletSpec, loadLimit, pipePalletSpec, topLoadActive } from '../lib/packing.js'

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

const Radios = ({ name, value, onChange, options }) => (
  <fieldset className="grid gap-1">
    <legend className="text-xs font-medium text-slate-600">Mode muat</legend>
    {options.map(([v, text]) => (
      <label key={v} className="flex items-center gap-2 text-sm">
        <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
        {text}
      </label>
    ))}
  </fieldset>
)

const Badge = ({ children, over }) => (
  <p className={`rounded p-2 text-xs ${over ? 'bg-red-100 font-semibold text-red-800' : 'bg-slate-100'}`}>{children}</p>
)

const Toggle = ({ label, checked, onChange, disabled }) => (
  <label className={`flex items-center gap-2 text-sm ${disabled ? 'text-slate-400' : ''}`}>
    <input type="checkbox" disabled={disabled} checked={checked} onChange={(e) => onChange(e.target.checked)} />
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

export default function InputPanel({ input, onChange, max }) {
  const { box, pipe } = input
  const setBox = (patch) => onChange({ ...input, box: { ...box, ...patch } })
  const setPipe = (patch) => onChange({ ...input, pipe: { ...pipe, ...patch } })
  const boxSpec = boxPalletSpec(box)
  const pipeSpec = pipePalletSpec(pipe)
  const cont = CONTAINERS[input.container]
  const qtyBox = Math.max(0, Math.floor(+box.qty || 0))
  const qtyPipe = Math.max(0, Math.floor(+pipe.qty || 0))
  const palletsNeeded = boxSpec.capacity ? Math.ceil(qtyBox / boxSpec.capacity) : 0
  const bundlesNeeded = pipeSpec.capacity ? Math.ceil(qtyPipe / pipeSpec.capacity) : 0
  const percent = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '-')
  const canTopLoad = pipe.mode === 'loose' && qtyBox > 0 && qtyPipe > 0

  return (
    <aside className="space-y-4">
      <Section title="Kontainer" color="bg-slate-500">
        <Select label="Jenis kontainer" value={input.container}
          onChange={(v) => onChange({ ...input, container: v })}
          options={Object.entries(CONTAINERS).map(([k, c]) => [k, `${c.label} (${c.length}×${c.width}×${c.height}, pintu ${c.door})`])} />
        <NumberField label="Batas tinggi muat (cm), kosong = tinggi pintu" value={input.heightLimit}
          placeholder={String(cont.door)}
          onChange={(v) => onChange({ ...input, heightLimit: v })} />
      </Section>

      <Section title="Muatan Box" color="bg-blue-500">
        <NumberField label="Jumlah order (box)" value={box.qty} onChange={(v) => setBox({ qty: v })} />
        <Radios name="boxMode" value={box.mode} onChange={(v) => setBox({ mode: v })}
          options={[['pallet', 'Pallet (Maks 144 box/pallet)'], ['loose', 'Curah (Loose)']]} />
        {box.mode === 'pallet' ? (
          <Badge over={palletsNeeded > max.boxPallets}>
            {palletsNeeded} pallet terbentuk · kapasitas {max.boxPallets} pallet · sisa {Math.max(0, max.boxPallets - palletsNeeded)}
            <span className="block text-slate-500">Acuan pallet 110×110: {cont.palletRef}. Hitungan di atas memakai tapak pallet Anda.</span>
          </Badge>
        ) : (
          <Badge over={qtyBox > max.looseBoxes}>
            Maks ±{max.looseBoxes} box · terpakai {percent(qtyBox, max.looseBoxes)}
            <span className="block font-normal text-slate-500">Angka acuan {cont.label}: ±{cont.boxRef}</span>
          </Badge>
        )}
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
        <Radios name="pipeMode" value={pipe.mode} onChange={(v) => setPipe({ mode: v })}
          options={[['pallet', 'Packing / Bundle'], ['loose', 'Curah (Loose)']]} />
        {pipe.mode === 'pallet' ? (
          <Badge over={bundlesNeeded > max.pipeBundles}>
            {bundlesNeeded} bundle terbentuk · maks {max.pipeBundles} bundle ({max.pipeBundles * pipeSpec.capacity} batang)
          </Badge>
        ) : (
          <Badge over={qtyPipe > max.loosePipes}>
            Maks {max.loosePipes} batang (sarang lebah, {max.lines} deret × {max.perLine}) · terpakai {percent(qtyPipe, max.loosePipes)}
            {qtyPipe > max.loosePipes && <span className="block">Qty melebihi batas!</span>}
          </Badge>
        )}
        <NumberField label="Panjang pipa (cm)" value={pipe.length} onChange={(v) => setPipe({ length: v })} />
        <Select label="Tipe pipa" value={pipe.type} onChange={(v) => setPipe({ type: v })}
          options={[['160', 'Tipe 160 (Ø 16 cm)'], ['110', 'Tipe 110 (Ø 10 cm)'], ['custom', 'Custom']]} />
        {pipe.type === 'custom' && (
          <NumberField label="Diameter luar (cm)" value={pipe.customDiameter} onChange={(v) => setPipe({ customDiameter: v })} />
        )}
        {pipe.mode === 'pallet' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Lebar bundle (cm)" value={pipe.bundleWidth} onChange={(v) => setPipe({ bundleWidth: v })} />
              <NumberField label="Tinggi bundle (cm)" value={pipe.bundleHeight} onChange={(v) => setPipe({ bundleHeight: v })} />
            </div>
            <Select label="Susunan (samping × atas)" value={pipe.preset}
              onChange={(v) => setPipe(v === '5x5' || v === '5x4' ? { preset: v, across: 5, up: v === '5x5' ? 5 : 4 } : { preset: v })}
              options={[['auto', 'Otomatis dari ukuran bundle'], ['5x5', '5 × 5 = 25 batang'], ['5x4', '5 × 4 = 20 batang'], ['custom', 'Input manual']]} />
            {pipe.preset === 'custom' && (
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="Ke samping" value={pipe.across} onChange={(v) => setPipe({ across: v })} />
                <NumberField label="Ke atas" value={pipe.up} onChange={(v) => setPipe({ up: v })} />
              </div>
            )}
            <p className="rounded bg-orange-50 p-2 text-xs">
              {pipeSpec.across} × {pipeSpec.up} = {pipeSpec.capacity} batang/bundle · {pipeSpec.length} × {pipeSpec.width} × {pipeSpec.fullHeight} cm (termasuk kayu)
            </p>
            <Toggle label="Boleh Ditumpuk (Stackable)" checked={pipe.stackable} onChange={(v) => setPipe({ stackable: v })} />
          </>
        )}
      </Section>

      <Section title="Campuran" color="bg-purple-500">
        <Toggle label="Susun Box di atas Pipa (jika Pipa Curah)" disabled={!canTopLoad}
          checked={topLoadActive(input)} onChange={(v) => onChange({ ...input, topLoad: v })} />
        {topLoadActive(input) && (
          <>
            <NumberField label="Tebal alas sekat / dunnage (cm)" value={input.dunnage}
              onChange={(v) => onChange({ ...input, dunnage: v })} />
            <p className="text-xs text-slate-500">
              Box di atas pipa disusun curah. Sisanya masuk ruang belakang sesuai mode box. Batas tinggi {loadLimit(input)} cm.
            </p>
          </>
        )}
      </Section>

      <button className="w-full rounded border border-slate-300 bg-white py-2 text-sm hover:bg-slate-50"
        onClick={() => onChange(DEFAULT_INPUT)}>Reset ke contoh awal</button>
    </aside>
  )
}
