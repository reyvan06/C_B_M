const fmt = (n) => Math.round(n)
const endX = (u) => u.x + (u.length ?? u.nx * u.il)

/** Instruksi kerja otomatis untuk operator, mengikuti urutan muat. */
export function buildInstructions(result) {
  const { units, unplaced, stats, container } = result
  const steps = []
  const groups = []
  for (const u of units) {
    const key = u.kind === 'looseBox' ? `looseBox-${!!u.onTop}` : u.kind
    const last = groups[groups.length - 1]
    if (last && last.key === key) last.items.push(u)
    else groups.push({ key, items: [u] })
  }
  for (const { items } of groups) {
    const { kind, onTop } = items[0]
    const from = fmt(Math.min(...items.map((u) => u.x)))
    const to = fmt(Math.max(...items.map(endX)))
    const area = `pada posisi ${from}–${to} cm dari dinding depan`
    const total = items.reduce((s, u) => s + (u.count ?? 0), 0)
    if (kind.endsWith('Pallet')) {
      const floor = items.filter((u) => u.level === 1).length
      const upper = items.length - floor
      const name = kind === 'pipePallet' ? `Bundle Pipa ${fmt(items[0].length)} cm (membujur)` : 'Pallet Box'
      const rot = items.filter((u) => u.rotated).length
      steps.push(
        `Masukkan ${items.length} ${name} ${area}: ${floor} di lantai` +
          (upper ? ` dan ${upper} ditumpuk di tingkat 2` : '') +
          (rot ? ` (${rot} pallet diputar 90°)` : '') + '.',
      )
    } else if (kind === 'loosePipe') {
      const height = Math.max(...items.map((u) => u.height))
      steps.push(`Susun ${total} batang pipa curah ${area} dengan pola sarang lebah, tinggi ${height.toFixed(1)} cm. Pasang ganjal di sisi agar pipa tidak menggelinding.`)
    } else if (kind === 'dunnage') {
      steps.push(`Letakkan alas sekat (triplek/dunnage) ${area} di atas tumpukan pipa. Ganjal celah jika baris teratas tidak penuh.`)
    } else {
      const where = onTop ? 'di atas alas sekat' : 'di ruang kosong'
      steps.push(`Susun ${total} box curah ${where}, ${area}. Isi dari depan ke arah pintu, bawah ke atas.`)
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
