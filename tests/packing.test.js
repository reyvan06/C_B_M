import { describe, it, expect } from 'vitest'
import { packContainer, boxPalletSpec, pipePalletSpec } from '../src/lib/packing.js'
import { DEFAULT_INPUT, CONTAINERS } from '../src/lib/constants.js'

const make = (container = '20ft', box = {}, pipe = {}) => ({
  ...DEFAULT_INPUT, container,
  box: { ...DEFAULT_INPUT.box, ...box },
  pipe: { ...DEFAULT_INPUT.pipe, ...pipe },
})

const boxesOf = (u) => {
  if (u.kind.endsWith('Pallet')) return [{ x: u.x, y: u.y, z: u.z, l: u.length, h: u.height, w: u.width }]
  return [{ x: u.x, y: u.y, z: u.z, l: u.nx * u.il, h: u.ny * u.ih, w: u.nz * u.iw }]
}
const hit = (a, b) =>
  a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h && a.z < b.z + b.w && b.z < a.z + a.w

describe('spesifikasi', () => {
  it('pallet box default 144 box, tinggi 222', () => {
    expect(boxPalletSpec(DEFAULT_INPUT.box)).toMatchObject({ capacity: 144, fullHeight: 222 })
  })
  it('pallet pipa 160 5x5 tinggi 100, lebar 110', () => {
    expect(pipePalletSpec(DEFAULT_INPUT.pipe)).toMatchObject({ capacity: 25, fullHeight: 100, width: 110 })
  })
})

describe('packing', () => {
  it('contoh campuran 20ft: 4 pallet pipa + 2 pallet box', () => {
    const r = packContainer(make())
    expect(r.fits).toBe(true)
    expect(r.stats).toMatchObject({ pipePallets: 4, boxPallets: 2 })
    expect(r.units.filter((u) => u.kind === 'boxPallet').every((u) => u.x === 400)).toBe(true)
  })
  it('40ft muat 3 baris x 2 kolom x 2 tingkat pallet pipa', () => {
    const r = packContainer(make('40ft', { qty: 0 }, { qty: 325 }))
    expect(r.stats.pipePallets).toBe(12)
    expect(r.unplaced.pipePallets).toBe(1)
  })
  it('curah box maksimal 10 tingkat', () => {
    const r = packContainer(make('20ft', { qty: 100000, mode: 'loose' }, { qty: 0 }))
    expect(r.fits).toBe(false)
    expect(Math.max(...r.units.map((u) => u.y + u.ny * u.ih))).toBeLessThanOrEqual(239)
    expect(r.stats.looseBoxes + r.unplaced.boxes).toBe(100000)
  })
  it('tidak ada tabrakan dan tidak keluar kontainer di berbagai kombinasi', () => {
    for (const c of Object.keys(CONTAINERS))
      for (const bm of ['pallet', 'loose'])
        for (const pm of ['pallet', 'loose'])
          for (const bs of [true, false])
            for (const [bq, pq, type] of [[500, 60, '160'], [3000, 500, '110'], [37, 7, 'custom']]) {
              const r = packContainer(make(c, { qty: bq, mode: bm, stackable: bs }, { qty: pq, mode: pm, type }))
              const all = r.units.flatMap(boxesOf)
              const placedB = r.units.filter((u) => u.kind.toLowerCase().includes('box')).reduce((s, u) => s + u.count, 0)
              const placedP = r.units.filter((u) => u.kind.toLowerCase().includes('pipe')).reduce((s, u) => s + u.count, 0)
              expect(placedB + r.unplaced.boxes).toBe(bq)
              expect(placedP + r.unplaced.pipes).toBe(pq)
              all.forEach((a, i) => {
                expect(a.x + a.l).toBeLessThanOrEqual(r.container.length + 1e-6)
                expect(a.z + a.w).toBeLessThanOrEqual(r.container.width + 1e-6)
                expect(a.y + a.h).toBeLessThanOrEqual(r.limit + 1e-6)
                all.slice(i + 1).forEach((b) => expect(hit(a, b)).toBe(false))
              })
            }
  })
})

describe('lebar kontainer 240 cm', () => {
  it.each([['20ft', 210], ['40ft', 630]])('pipa 160 curah di %s: 15 per tingkat, %i batang', (c, total) => {
    const r = packContainer(make(c, { qty: 0 }, { qty: total, mode: 'loose' }))
    expect(r.fits).toBe(true)
    expect(r.units[0]).toMatchObject({ nz: 15, ny: 14, z: 0 })
    expect(r.units.reduce((s, u) => s + u.count, 0)).toBe(total)
  })
})
