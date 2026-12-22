/**
 * Logika packing murni (tanpa React). Satuan cm.
 * Sumbu: x = panjang (0 = dinding depan/terdalam, membesar ke pintu),
 *        y = tinggi, z = lebar.
 */
import { CONTAINERS, MAX_BOX_PER_PALLET, MAX_STACK_LEVEL, PIPE_WOOD } from './constants.js'

const EPS = 1e-6
const num = (v, min = 0) => (Number.isFinite(+v) && +v > min ? +v : min)
const int = (v, min = 0) => Math.max(min, Math.floor(num(v, 0)))

export const containerOf = (input) => CONTAINERS[input.container] ?? CONTAINERS['20gp']

export const loadLimit = (input) => {
  const c = containerOf(input)
  return Math.min(num(input.heightLimit, 0) || c.door, c.height)
}

export const topLoadActive = (input) =>
  !!input.topLoad && input.pipe.mode === 'loose' && int(input.pipe.qty) > 0 && int(input.box.qty) > 0

/** Susunan sarang lebah pada penampang: isi baris demi baris dari bawah. */
export function hexRows(width, limit, d, max = Infinity) {
  const rows = []
  const rise = (d * Math.sqrt(3)) / 2
  let left = max
  for (let r = 0; left > 0; r++) {
    const y = r * rise, offset = r % 2 ? d / 2 : 0
    if (y + d > limit + EPS) break
    const n = Math.min(left, Math.floor((width - offset + EPS) / d))
    if (n < 1) break
    rows.push({ y, offset, n })
    left -= n
  }
  return rows
}

export const pipeDiameter = (p) =>
  p.type === '160' ? 16 : p.type === '110' ? 10 : num(p.customDiameter, 1)

export function boxPalletSpec(box) {
  const l = num(box.length, 1), w = num(box.width, 1), h = num(box.height, 1)
  const perLength = int(box.perLength, 1), perWidth = int(box.perWidth, 1), layers = int(box.layers, 1)
  const perLayer = perLength * perWidth
  const capacity = Math.min(MAX_BOX_PER_PALLET, perLayer * layers)
  const footHeight = num(box.footHeight)
  return {
    perLength, perWidth, perLayer, capacity, footHeight,
    rawCapacity: perLayer * layers,
    // tapak efektif: jika susunan box melebihi pallet, box menjorok
    length: Math.max(num(box.palletLength, 1), perLength * l),
    width: Math.max(num(box.palletWidth, 1), perWidth * w),
    fullHeight: footHeight + Math.ceil(capacity / perLayer) * h,
    overhang: perLength * l > num(box.palletLength, 1) || perWidth * w > num(box.palletWidth, 1),
  }
}

export function pipePalletSpec(pipe) {
  const d = pipeDiameter(pipe)
  const bw = num(pipe.bundleWidth, 1), bh = num(pipe.bundleHeight, 1)
  const wood = PIPE_WOOD.bottom + PIPE_WOOD.top
  const auto = pipe.preset === 'auto'
  const across = auto ? Math.max(0, Math.floor((bw - 2 * PIPE_WOOD.side + EPS) / d)) : int(pipe.across, 1)
  const up = auto ? Math.max(0, Math.floor((bh - wood + EPS) / d)) : int(pipe.up, 1)
  return {
    d, across, up,
    capacity: across * up,
    length: num(pipe.length, 1),
    width: Math.max(bw, across * d + 2 * PIPE_WOOD.side),
    fullHeight: wood + up * d,
  }
}

export function buildPallets(input) {
  const out = { pipe: [], box: [] }
  const { pipe, box } = input

  if (pipe.mode === 'pallet') {
    const s = pipePalletSpec(pipe)
    let left = int(pipe.qty)
    const n = s.capacity ? Math.min(Math.ceil(left / s.capacity), 2000) : 0
    for (let i = 0; i < n; i++) {
      const count = Math.min(left, s.capacity)
      left -= count
      const rows = Math.ceil(count / s.across)
      out.pipe.push({
        kind: 'pipePallet', count, d: s.d, across: s.across, length: s.length, width: s.width,
        height: PIPE_WOOD.bottom + PIPE_WOOD.top + rows * s.d,
        stackable: !!pipe.stackable, flatTop: true,
      })
    }
  }

  if (box.mode === 'pallet') {
    const s = boxPalletSpec(box)
    let left = int(box.qty)
    const n = Math.min(Math.ceil(left / s.capacity), 2000)
    for (let i = 0; i < n; i++) {
      const count = Math.min(left, s.capacity)
      left -= count
      out.box.push({
        kind: 'boxPallet', count, length: s.length, width: s.width,
        height: s.footHeight + Math.ceil(count / s.perLayer) * num(box.height, 1),
        stackable: !!box.stackable, flatTop: count % s.perLayer === 0,
        perLength: s.perLength, perWidth: s.perWidth, footHeight: s.footHeight,
        item: { l: num(box.length, 1), w: num(box.width, 1), h: num(box.height, 1) },
      })
    }
  }
  return out
}

const overlap = (a, b) =>
  a.x < b.x + b.length - EPS && b.x < a.x + a.length - EPS &&
  a.z < b.z + b.width - EPS && b.z < a.z + a.width - EPS

/** Letakkan 1 pallet: tumpuk di kolom terdepan dulu, kalau tidak bisa cari posisi lantai baru. */
function placePallet(state, p) {
  const { cont, limit, solids, pallets } = state
  if (p.height > limit + EPS) return false

  // 1) tumpuk
  const bases = pallets
    .filter((b) => !b.covered && b.stackable && b.flatTop && p.stackable && b.level < MAX_STACK_LEVEL)
    .filter((b) => !(p.kind === 'pipePallet' && b.kind === 'boxPallet'))
    .filter((b) => p.length <= b.length + EPS && p.width <= b.width + EPS)
    .filter((b) => b.y + b.height + p.height <= limit + EPS)
    // jangan menumpuk di atas area yang sudah terisi muatan curah
    .filter((b) => !solids.some((s) => s.loose && overlap(s, { x: b.x, z: b.z, length: p.length, width: p.width })))
    .sort((a, b) => a.x - b.x || a.z - b.z)
  if (bases.length) {
    const b = bases[0]
    b.covered = true
    commit(state, p, b.x, b.y + b.height, b.z, b.level + 1, p.length, p.width)
    return true
  }

  // 2) posisi lantai baru. Pallet pipa wajib membujur; pallet box boleh diputar.
  const orientations = [[p.length, p.width]]
  if (p.kind === 'boxPallet') orientations.push([p.width, p.length])
  const xs = [...new Set([0, ...solids.map((s) => s.x + s.length)])].sort((a, b) => a - b)
  const zs = [...new Set([0, ...solids.map((s) => s.z + s.width)])].sort((a, b) => a - b)
  for (const [length, width] of orientations) {
    for (const x of xs) {
      if (x + length > cont.length + EPS) continue
      for (const z of zs) {
        if (z + width > cont.width + EPS) continue
        if (solids.some((s) => overlap(s, { x, z, length, width }))) continue
        commit(state, p, x, 0, z, 1, length, width)
        return true
      }
    }
  }
  return false
}

function commit(state, p, x, y, z, level, length, width) {
  const placed = { ...p, x, y, z, level, length, width, rotated: length !== p.length }
  state.pallets.push(placed)
  state.units.push(placed)
  const top = p.stackable && p.flatTop && level < MAX_STACK_LEVEL ? y + p.height : Infinity
  state.solids.push({ x, z, length, width, top })
}

/** Cari persegi bertumpuan rata yang memuat item curah paling banyak. */
function bestRegion(state, orientations, h, onlyRaised) {
  const { cont, limit, solids } = state
  const cuts = (max, vals) =>
    [...new Set([0, max, ...vals.filter((v) => v > 0 && v < max)])].sort((a, b) => a - b)
  const xs = cuts(cont.length, solids.flatMap((s) => [s.x, s.x + s.length]))
  const zs = cuts(cont.width, solids.flatMap((s) => [s.z, s.z + s.width]))
  const base = xs.slice(0, -1).map((x, i) =>
    zs.slice(0, -1).map((z, j) => {
      const cell = { x, z, length: xs[i + 1] - x, width: zs[j + 1] - z }
      return solids.reduce((m, s) => (overlap(s, cell) ? Math.max(m, s.top) : m), 0)
    }),
  )
  let best = null
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const y = base[i][j]
      const ny = Math.floor((limit - y + EPS) / h)
      if (ny < 1 || (onlyRaised && y < EPS)) continue
      let jMax = zs.length - 2
      for (let i2 = i; i2 < xs.length - 1; i2++) {
        let k = j
        while (k <= jMax && Math.abs(base[i2][k] - y) < EPS) k++
        jMax = k - 1
        if (jMax < j) break
        for (let j2 = j; j2 <= jMax; j2++) {
          for (const o of orientations) {
            const nx = Math.floor((xs[i2 + 1] - xs[i] + EPS) / o.il)
            const nz = Math.floor((zs[j2 + 1] - zs[j] + EPS) / o.iw)
            const cap = nx * ny * nz
            if (cap < 1) continue
            const better = !best || cap > best.cap || (cap === best.cap && (xs[i] < best.x || (xs[i] === best.x && y < best.y)))
            if (better) best = { cap, x: xs[i], y, z: zs[j], nx, ny, nz, il: o.il, iw: o.iw }
          }
        }
      }
    }
  }
  return best
}

/** Isi box curah. Mengembalikan jumlah yang TIDAK muat. */
function placeLoose(state, qty, orientations, h, { onTop = false } = {}) {
  let left = qty
  for (let guard = 0; left > 0 && guard < 200; guard++) {
    const r = bestRegion(state, orientations, h, onTop)
    if (!r) break
    const count = Math.min(left, r.cap)
    const slices = Math.ceil(count / (r.ny * r.nz))
    state.units.push({
      kind: 'looseBox', onTop, x: r.x, y: r.y, z: r.z,
      nx: slices, ny: r.ny, nz: r.nz, il: r.il, iw: r.iw, ih: h, count,
    })
    // area yang terpakai tidak diisi lagi
    state.solids.push({ x: r.x, z: r.z, length: slices * r.il, width: r.nz * r.iw, top: Infinity, loose: true })
    left -= count
  }
  return left
}

/** Pipa curah sarang lebah, satu deret = sepanjang pipa, selebar kontainer. */
function placePipes(state, qty, d, length, dunnage) {
  const { cont, limit, solids } = state
  let left = qty
  let x = solids.reduce((m, s) => Math.max(m, s.x + s.length), 0)
  while (left > 0 && x + length <= cont.length + EPS) {
    const rows = hexRows(cont.width, limit, d, left)
    if (!rows.length) break
    const count = rows.reduce((s, r) => s + r.n, 0)
    const height = rows[rows.length - 1].y + d
    state.units.push({ kind: 'loosePipe', x, y: 0, z: 0, length, width: cont.width, height, d, rows, count })
    let top = Infinity
    if (dunnage && height + dunnage.thickness + dunnage.boxHeight <= limit + EPS) {
      // jika hanya satu baris, sekat selebar baris pipa saja agar tidak menggantung
      const width = rows.length === 1 ? Math.min(cont.width, rows[0].n * d) : cont.width
      top = height + dunnage.thickness
      dunnage.decks.push({ kind: 'dunnage', x, y: height, z: 0, length, width, height: dunnage.thickness })
      if (width < cont.width) solids.push({ x, z: width, length, width: cont.width - width, top: Infinity })
      solids.push({ x, z: 0, length, width, top })
    } else {
      solids.push({ x, z: 0, length, width: cont.width, top })
    }
    left -= count
    x += length
  }
  return left
}

const boxOrientations = (box) => {
  const l = num(box.length, 1), w = num(box.width, 1)
  return [{ il: l, iw: w }, { il: w, iw: l }]
}

function runStrategy(input, order) {
  const cont = containerOf(input)
  const limit = loadLimit(input)
  const state = { cont, limit, solids: [], pallets: [], units: [] }
  const unplaced = { pipePallets: 0, boxPallets: 0, pipes: 0, boxes: 0 }
  const top = topLoadActive(input)
  let boxInput = input

  for (const type of order) {
    const cfg = input[type]
    if (type === 'box' && top) {
      // box di atas sekat dulu (selalu curah), sisanya mengikuti mode box
      const left = placeLoose(state, int(cfg.qty), boxOrientations(cfg), num(cfg.height, 1), { onTop: true })
      boxInput = { ...input, box: { ...cfg, qty: left } }
    }
    const active = type === 'box' ? boxInput[type] : cfg
    if (cfg.mode === 'pallet') {
      const pallets = buildPallets(type === 'box' ? boxInput : input)[type]
      const failed = new Set()
      for (const p of pallets) {
        const key = `${p.height}|${p.flatTop}`
        if (!failed.has(key) && placePallet(state, p)) continue
        failed.add(key)
        unplaced[type === 'pipe' ? 'pipePallets' : 'boxPallets']++
        unplaced[type === 'pipe' ? 'pipes' : 'boxes'] += p.count
      }
      // yang tidak bisa dibentuk menjadi pallet tetap dihitung tidak muat
      const simulated = pallets.reduce((s, p) => s + p.count, 0)
      const rest = int(active.qty) - simulated
      if (rest > 0) unplaced[type === 'pipe' ? 'pipes' : 'boxes'] += rest
    } else if (type === 'pipe') {
      const dunnage = top
        ? { thickness: num(input.dunnage), boxHeight: num(input.box.height, 1), decks: [] }
        : null
      unplaced.pipes = placePipes(state, int(cfg.qty), pipeDiameter(cfg), num(cfg.length, 1), dunnage)
      if (dunnage) state.units.push(...dunnage.decks)
    } else {
      unplaced.boxes = placeLoose(state, int(active.qty), boxOrientations(active), num(active.height, 1))
    }
  }
  return { ...state, unplaced }
}

/** Kapasitas kontainer jika hanya diisi satu jenis muatan. */
export function maxCapacity(input) {
  const cont = containerOf(input), limit = loadLimit(input)
  const empty = () => ({ cont, limit, solids: [], pallets: [], units: [] })
  const fillPallets = (p) => {
    const state = empty()
    let n = 0
    while (p && n < 500 && placePallet(state, p)) n++
    return n
  }
  const full = (type) => {
    const probe = { ...input, [type]: { ...input[type], mode: 'pallet', qty: 1e5 } }
    return buildPallets(probe)[type][0]
  }
  const d = pipeDiameter(input.pipe)
  const lines = Math.floor((cont.length + EPS) / num(input.pipe.length, 1))
  const perLine = hexRows(cont.width, limit, d).reduce((s, r) => s + r.n, 0)
  const h = num(input.box.height, 1)
  return {
    looseBoxes: 1e9 - placeLoose(empty(), 1e9, boxOrientations(input.box), h),
    boxPallets: fillPallets(full('box')),
    pipeBundles: fillPallets(full('pipe')),
    lines, perLine, loosePipes: lines * perLine,
  }
}

export function packContainer(input) {
  const cont = containerOf(input)
  // Coba dua urutan, pilih yang paling banyak memuat (seri: pipa dulu)
  const a = runStrategy(input, ['pipe', 'box'])
  const b = topLoadActive(input) ? a : runStrategy(input, ['box', 'pipe'])
  const boxVol = (num(input.box.length, 1) * num(input.box.width, 1) * num(input.box.height, 1))
  const pipeVol = pipeDiameter(input.pipe) ** 2 * num(input.pipe.length, 1)
  const leftVol = (r) => r.unplaced.boxes * boxVol + r.unplaced.pipes * pipeVol
  const best = leftVol(b) < leftVol(a) - EPS ? b : a
  const { units, unplaced, limit } = best

  const volume = (u) =>
    u.kind === 'looseBox' ? u.count * u.il * u.iw * u.ih
    : u.kind === 'loosePipe' ? u.count * u.d ** 2 * u.length
    : u.length * u.width * u.height
  const used = units.reduce((s, u) => s + volume(u), 0) / 1e6
  const capacity = (cont.length * cont.width * cont.height) / 1e6
  const cargo = (int(input.box.qty) * boxVol + int(input.pipe.qty) * pipeVol) / 1e6
  const usedLength = units.reduce((m, u) => Math.max(m, u.x + (u.length ?? u.nx * u.il)), 0)
  const of = (k) => units.filter((u) => u.kind === k)
  const sum = (list) => list.reduce((s, u) => s + u.count, 0)
  const pile = of('loosePipe').reduce((m, u) => Math.max(m, u.height), 0)

  return {
    container: cont, limit, units, unplaced,
    fits: unplaced.boxes === 0 && unplaced.pipes === 0,
    stats: {
      used, capacity, cargo,
      utilization: (used / capacity) * 100,
      freeCbm: Math.max(0, capacity - used),
      freeLength: Math.max(0, cont.length - usedLength),
      pipePallets: of('pipePallet').length, boxPallets: of('boxPallet').length,
      loosePipes: sum(of('loosePipe')), looseBoxes: sum(of('looseBox')),
      boxesOnTop: sum(of('looseBox').filter((u) => u.onTop)),
      boxesOnFloor: sum(of('boxPallet')) + sum(of('looseBox').filter((u) => !u.onTop)),
      pipeHeight: pile,
    },
  }
}

export function warnings(input, result) {
  const list = []
  const { limit, container, unplaced } = result
  if (unplaced.boxes || unplaced.pipes) {
    list.push(`Muatan melebihi batas tinggi ${limit} cm atau panjang dalam ${container.length} cm: ${unplaced.pipes} batang pipa dan ${unplaced.boxes} box tidak muat.`)
  }
  if (input.box.qty > 0 && input.box.mode === 'pallet') {
    const s = boxPalletSpec(input.box)
    if (s.fullHeight > limit) list.push(`Tinggi pallet box ${s.fullHeight} cm melebihi batas tinggi ${limit} cm.`)
    if (s.overhang) list.push('Susunan box melebihi tapak pallet (menjorok). Perbesar pallet atau ubah formasi.')
    if (s.rawCapacity > MAX_BOX_PER_PALLET) list.push(`Formasi ${s.rawCapacity} box dibatasi ${MAX_BOX_PER_PALLET} box per pallet.`)
  }
  if (input.pipe.qty > 0) {
    if (+input.pipe.length > container.length) list.push('Panjang pipa melebihi panjang dalam kontainer.')
    if (input.pipe.mode === 'pallet') {
      const s = pipePalletSpec(input.pipe)
      if (!s.capacity) list.push('Ukuran bundle terlalu kecil untuk satu batang pipa.')
      if (s.fullHeight > limit) list.push(`Tinggi bundle pipa ${s.fullHeight} cm melebihi batas tinggi ${limit} cm.`)
      if (s.width > container.width) list.push(`Lebar bundle pipa ${s.width} cm melebihi lebar kontainer.`)
    } else {
      const max = maxCapacity(input).loosePipes
      if (+input.pipe.qty > max) list.push(`Qty pipa ${input.pipe.qty} batang melebihi kapasitas curah ${max} batang.`)
    }
  }
  return list
}
