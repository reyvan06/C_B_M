const fmt = (n) => Math.round(n)

/** Instruksi kerja otomatis untuk operator, mengikuti urutan muat. */
export function buildInstructions(result) {
  const { units, unplaced, stats, container } = result
  const steps = []
  const groups = []
  for (const u of units) {
    const last = groups[groups.length - 1]
    if (last && last.kind === u.kind) last.items.push(u)
    else groups.push({ kind: u.kind, items: [u] })
  }
  for (const { kind, items } of groups) {
    const from = fmt(Math.min(...items.map((u) => u.x)))
    const to = fmt(Math.max(...items.map((u) => u.x + (u.length ?? u.nx * u.il))))
    const area = `pada posisi ${from}–${to} cm dari dinding depan`
    if (kind.endsWith('Pallet')) {
      const floor = items.filter((u) => u.level === 1).length
      const upper = items.length - floor
      const name = kind === 'pipePallet' ? `Pallet Pipa ${fmt(items[0].length)} cm (membujur)` : 'Pallet Box'
      const rot = items.filter((u) => u.rotated).length
      steps.push(
        `Masukkan ${items.length} ${name} ${area}: ${floor} di lantai` +
          (upper ? ` dan ${upper} ditumpuk di tingkat 2` : '') +
          (rot ? ` (${rot} pallet diputar 90°)` : '') + '.',
      )
    } else {
      const total = items.reduce((s, u) => s + u.count, 0)
      const name = kind === 'loosePipe' ? 'batang pipa curah' : 'box curah'
      const raised = items.some((u) => u.y > 0) ? ', sebagian diletakkan di atas muatan lain' : ''
      steps.push(`Susun ${total} ${name} ${area}${raised}. Isi dari depan ke arah pintu, bawah ke atas.`)
    }
  }
  if (units.length) {
    steps.push(`Sisa panjang di dekat pintu ${fmt(stats.freeLength)} cm dari ${container.length} cm. Pasang lashing/dunnage pada celah agar muatan tidak bergeser.`)
  }
  if (unplaced.boxes || unplaced.pipes) {
    steps.push(`TIDAK MUAT: ${unplaced.boxes} box dan ${unplaced.pipes} batang pipa. Siapkan kontainer tambahan atau pilih ukuran lebih besar.`)
  }
  return steps
}
