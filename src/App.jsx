import { useMemo, useState } from 'react'
import InputPanel from './components/InputPanel.jsx'
import Dashboard from './components/Dashboard.jsx'
import Scene3D from './components/Scene3D.jsx'
import Instructions from './components/Instructions.jsx'
import { DEFAULT_INPUT } from './lib/constants.js'
import { maxCapacity, packContainer, warnings } from './lib/packing.js'

export default function App() {
  const [input, setInput] = useState(DEFAULT_INPUT)
  const result = useMemo(() => packContainer(input), [input])
  const alerts = useMemo(() => warnings(input, result), [input, result])

  const max = useMemo(() => maxCapacity(input), [input])

  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 px-4 py-3 text-white">
        <h1 className="text-lg font-bold">Kalkulator CBM & Simulasi Muat Kontainer</h1>
        <p className="text-xs text-slate-300">Container Load Planning untuk ekspor box & pipa</p>
      </header>
      <main className="grid gap-4 p-4 lg:grid-cols-[340px_1fr]">
        <InputPanel input={input} onChange={setInput} max={max} />
        <div className="flex min-w-0 flex-col gap-4">
          <Dashboard result={result} alerts={alerts} />
          <Scene3D result={result} />
          <Instructions result={result} />
        </div>
      </main>
    </div>
  )
}
