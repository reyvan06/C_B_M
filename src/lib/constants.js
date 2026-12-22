// Semua ukuran dalam cm
export const CONTAINERS = {
  '20ft': { label: "20 ft Standard", length: 590, width: 240, height: 239 },
  '40ft': { label: "40 ft Standard", length: 1203, width: 240, height: 239 },
  '40hc': { label: "40 ft High Cube", length: 1203, width: 240, height: 269 },
}

export const MAX_BOX_PER_PALLET = 144
export const MAX_STACK_LEVEL = 2

export const PIPE_WOOD = { bottom: 15, top: 5, side: 5, width: 110 }

export const DEFAULT_INPUT = {
  container: '20ft',
  heightLimit: null, // null = tinggi dalam kontainer
  box: {
    qty: 288, mode: 'pallet', length: 32, width: 26, height: 23,
    palletLength: 130, palletWidth: 110, footHeight: 15,
    perLength: 4, perWidth: 4, layers: 9, stackable: false,
  },
  pipe: {
    qty: 100, mode: 'pallet', length: 400, type: '160', customDiameter: 20,
    preset: '5x5', across: 5, up: 5, stackable: true,
  },
}
