// Semua ukuran dalam cm. height = tinggi dalam, door = tinggi pintu (batas muat)
export const CONTAINERS = {
  '20gp': { label: '20GP', length: 589, width: 240, height: 239, door: 228, boxRef: 1575, palletRef: '10' },
  '20hc': { label: '20HC', length: 589, width: 240, height: 269, door: 258, boxRef: 1800, palletRef: '10' },
  '40gp': { label: '40GP', length: 1203, width: 240, height: 239, door: 228, boxRef: 3276, palletRef: '20–21' },
  '40hc': { label: '40HC', length: 1203, width: 240, height: 269, door: 258, boxRef: 3744, palletRef: '20–21' },
}

export const MAX_BOX_PER_PALLET = 144
export const MAX_STACK_LEVEL = 2

export const PIPE_WOOD = { bottom: 15, top: 5, side: 5 }

export const DEFAULT_INPUT = {
  container: '20gp',
  heightLimit: null, // null = tinggi pintu kontainer
  topLoad: false,
  dunnage: 2,
  box: {
    qty: 288, mode: 'pallet', length: 32, width: 26, height: 23,
    palletLength: 130, palletWidth: 110, footHeight: 15,
    perLength: 4, perWidth: 4, layers: 9, stackable: false,
  },
  pipe: {
    qty: 100, mode: 'pallet', length: 400, type: '160', customDiameter: 20,
    bundleWidth: 110, bundleHeight: 110, preset: 'auto', across: 5, up: 5, stackable: true,
  },
}
