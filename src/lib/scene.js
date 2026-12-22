import { PIPE_WOOD } from './constants.js'

export const COLORS = {
  boxPallet: '#3b82f6', foot: '#a16207', wood: '#b45309', pipe: '#9ca3af',
  boxFloor: '#22c55e', boxTop: '#a855f7', loosePipe: '#475569', dunnage: '#facc15',
}
const GAP = 0.6 // celah visual antar item (cm)

// cuboid / silinder dinyatakan dengan titik sudut minimum dan ukurannya (cm)
const cuboid = (x, y, z, l, h, w, color) => ({ pos: [x + l / 2, y + h / 2, z + w / 2], size: [l, h, w], color })
const tube = (x, y, z, length, d, color) => ({ pos: [x + length / 2, y + d / 2, z + d / 2], size: [d - GAP, length, d - GAP], color })

function pipePallet(u) {
  const boxes = [], tubes = []
  const { bottom, top, side } = PIPE_WOOD
  const beams = 4, beam = 10
  for (let i = 0; i < beams; i++) {
    const x = u.x + (i * (u.length - beam)) / (beams - 1)
    boxes.push(cuboid(x, u.y, u.z, beam, bottom, u.width, COLORS.wood))
    boxes.push(cuboid(x, u.y + u.height - top, u.z, beam, top, u.width, COLORS.wood))
    for (const z of [u.z, u.z + u.width - side])
      boxes.push(cuboid(x, u.y + bottom, z, beam, u.height - bottom - top, side, COLORS.wood))
  }
  const z0 = u.z + (u.width - u.across * u.d) / 2
  for (let i = 0; i < u.count; i++) {
    const col = i % u.across, row = Math.floor(i / u.across)
    tubes.push(tube(u.x, u.y + bottom + row * u.d, z0 + col * u.d, u.length, u.d, COLORS.pipe))
  }
  return [{ boxes, tubes }]
}

function boxPallet(u) {
  const boxes = [cuboid(u.x, u.y, u.z, u.length, u.footHeight, u.width, COLORS.foot)]
  const [nx, nz] = u.rotated ? [u.perWidth, u.perLength] : [u.perLength, u.perWidth]
  const [il, iw] = u.rotated ? [u.item.w, u.item.l] : [u.item.l, u.item.w]
  const h = u.item.h
  const x0 = u.x + (u.length - nx * il) / 2, z0 = u.z + (u.width - nz * iw) / 2
  for (let i = 0; i < u.count; i++) {
    const layer = Math.floor(i / (nx * nz)), r = i % (nx * nz)
    boxes.push(cuboid(x0 + Math.floor(r / nz) * il, u.y + u.footHeight + layer * h, z0 + (r % nz) * iw,
      il - GAP, h - GAP, iw - GAP, COLORS.boxPallet))
  }
  return [{ boxes, tubes: [] }]
}

/** Box curah: satu langkah = satu irisan melintang, dari depan ke pintu. */
function looseBoxes(u) {
  const steps = []
  const color = u.onTop ? COLORS.boxTop : COLORS.boxFloor
  let left = u.count
  for (let ix = 0; ix < u.nx && left > 0; ix++) {
    const boxes = []
    for (let iy = 0; iy < u.ny && left > 0; iy++)
      for (let iz = 0; iz < u.nz && left > 0; iz++, left--)
        boxes.push(cuboid(u.x + ix * u.il, u.y + iy * u.ih, u.z + iz * u.iw, u.il - GAP, u.ih - GAP, u.iw - GAP, color))
    steps.push({ boxes, tubes: [] })
  }
  return steps
}

/** Pipa curah: satu langkah = satu baris sarang lebah. */
const loosePipes = (u) => u.rows.map((r) => ({
  boxes: [],
  tubes: Array.from({ length: r.n }, (_, i) =>
    tube(u.x, r.y, u.z + r.offset + i * u.d, u.length, u.d, COLORS.loosePipe)),
}))

const dunnage = (u) => [{ boxes: [cuboid(u.x, u.y, u.z, u.length, u.height, u.width, COLORS.dunnage)], tubes: [] }]

const BUILDERS = { pipePallet, boxPallet, looseBox: looseBoxes, loosePipe: loosePipes, dunnage }

/** Ubah hasil packing menjadi urutan langkah muat berisi primitif 3D. */
export const buildSteps = (units) => units.flatMap((u) => BUILDERS[u.kind](u))
