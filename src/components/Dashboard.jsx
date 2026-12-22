const Stat = ({ label, value, note }) => (
  <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
    <div className="text-xs text-slate-500">{label}</div>
    <div className="text-lg font-bold">{value}</div>
    {note && <div className="text-xs text-slate-500">{note}</div>}
  </div>
)

export default function Dashboard({ result, alerts }) {
  const { stats, unplaced, fits, container, units } = result
  const parts = [
    stats.pipePallets && `${stats.pipePallets} Bundle Pipa`,
    stats.boxPallets && `${stats.boxPallets} Pallet Box`,
    stats.loosePipes && `${stats.loosePipes} pipa curah`,
    stats.looseBoxes && `${stats.looseBoxes} box curah`,
  ].filter(Boolean)
  const over = [
    unplaced.pipes && `${unplaced.pipes} batang pipa${unplaced.pipePallets ? ` (${unplaced.pipePallets} bundle)` : ''}`,
    unplaced.boxes && `${unplaced.boxes} box${unplaced.boxPallets ? ` (${unplaced.boxPallets} pallet)` : ''}`,
  ].filter(Boolean)

  return (
    <div className="space-y-3">
      <div className={`flex flex-wrap items-center gap-3 rounded-lg p-3 text-white ${fits ? 'bg-green-600' : 'bg-red-600'}`}>
        <span className="rounded bg-white/20 px-3 py-1 text-sm font-bold">
          {fits ? 'CUKUP / MUAT' : 'OVERLOAD / TIDAK CUKUP'}
        </span>
        <span className="text-sm">
          {!fits && `Tidak muat: ${over.join(' dan ')}.`}
          {fits && !units.length && 'Belum ada muatan.'}
          {fits && units.length > 0 && `Sisa ${stats.freeCbm.toFixed(2)} CBM, sisa panjang ${Math.round(stats.freeLength)} cm di sisi pintu.`}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="CBM terpakai (termasuk pallet)" value={`${stats.used.toFixed(2)} / ${stats.capacity.toFixed(2)}`} note={container.label} />
        <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
          <div className="text-xs text-slate-500">Utilization</div>
          <div className="text-lg font-bold">{stats.utilization.toFixed(1)}%</div>
          <div className="mt-1 h-2 rounded bg-slate-200">
            <div className="h-2 rounded bg-blue-600" style={{ width: `${Math.min(100, stats.utilization)}%` }} />
          </div>
        </div>
        <Stat label="CBM barang order (tanpa pallet)" value={`${stats.cargo.toFixed(2)} CBM`} note="pipa dihitung Ø × Ø × panjang" />
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-sm">
        <span className="font-semibold">Rincian muatan: </span>{parts.join(' + ') || '-'}
      </div>
      {units.some((u) => u.kind === 'loosePipe') && (
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Box di atas pipa" value={stats.boxesOnTop} />
          <Stat label="Box di ruang belakang/lantai" value={stats.boxesOnFloor} />
          <Stat label="Tinggi tumpukan pipa" value={`${stats.pipeHeight.toFixed(1)} cm`}
            note={`headroom ${(result.limit - stats.pipeHeight).toFixed(1)} cm`} />
          <Stat label="Sisa ruang kontainer" value={`${stats.freeCbm.toFixed(2)} CBM`}
            note={`sisa panjang ${Math.round(stats.freeLength)} cm`} />
        </div>
      )}
      {alerts.map((a) => (
        <div key={a} role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-800">⚠ {a}</div>
      ))}
    </div>
  )
}
