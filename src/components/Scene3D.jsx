import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Edges, Html, OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { COLORS, buildSteps } from '../lib/scene.js'

const S = 0.01 // cm -> meter
const dummy = new THREE.Object3D()
const color = new THREE.Color()

function Instances({ items, cylinder }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    items.forEach((it, i) => {
      dummy.position.set(...it.pos.map((v) => v * S))
      dummy.scale.set(...it.size.map((v) => v * S))
      dummy.rotation.set(0, 0, cylinder ? Math.PI / 2 : 0) // silinder membujur searah x
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, color.set(it.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [items, cylinder])

  if (!items.length) return null
  return (
    <instancedMesh key={items.length} ref={ref} args={[undefined, undefined, items.length]} frustumCulled={false}>
      {cylinder ? <cylinderGeometry args={[0.5, 0.5, 1, 16]} /> : <boxGeometry />}
      <meshStandardMaterial />
    </instancedMesh>
  )
}

function ContainerFrame({ L, H, W }) {
  return (
    <group>
      <mesh position={[L / 2, H / 2, W / 2]}>
        <boxGeometry args={[L, H, W]} />
        <meshBasicMaterial color="#64748b" transparent opacity={0.07} depthWrite={false} />
        <Edges color="#0f172a" />
      </mesh>
      <mesh position={[L / 2, -0.03, W / 2]}>
        <boxGeometry args={[L, 0.04, W]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      {[['DEPAN', 0], ['PINTU', L]].map(([text, x]) => (
        <Html key={text} position={[x, H + 0.2, W / 2]} center zIndexRange={[10, 0]}>
          <span className="pointer-events-none rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">{text}</span>
        </Html>
      ))}
    </group>
  )
}

function CameraRig({ view, L, H, W }) {
  const size = useThree((s) => s.size)
  const target = [L / 2, H / 2, W / 2]

  if (view === '3d') {
    const fit = Math.max(1, 1.5 / (size.width / size.height))
    const d = Math.max(L * 0.8, 6) * fit
    return (
      <>
        <PerspectiveCamera makeDefault fov={45} position={[L / 2 + d * 0.55, H / 2 + d * 0.65, W / 2 + d * 0.95]} />
        <OrbitControls makeDefault target={target} />
      </>
    )
  }
  const top = view === 'top'
  const zoom = Math.min(size.width / (L * 1.15), size.height / ((top ? W : H) * 1.5))
  return (
    <>
      <OrthographicCamera makeDefault zoom={zoom} near={0.1} far={200}
        position={top ? [L / 2, 50, W / 2 + 0.001] : [L / 2, H / 2, 50]} />
      <OrbitControls makeDefault target={target} enableRotate={false}
        mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }}
        touches={{ ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN }} />
    </>
  )
}

const LEGEND = [
  ['pipe', 'Pipa (bundle)'], ['loosePipe', 'Pipa curah'], ['dunnage', 'Alas sekat'], ['boxTop', 'Box di atas pipa'],
  ['boxFloor', 'Box curah di lantai'], ['boxPallet', 'Pallet box'], ['wood', 'Kayu'],
]

const VIEWS = [['3d', '3D Perspektif'], ['top', 'Tampak Atas (2D Plan)'], ['side', 'Tampak Samping']]

export default function Scene3D({ result }) {
  const [view, setView] = useState('3d')
  const [progress, setProgress] = useState(100)
  const steps = useMemo(() => buildSteps(result.units), [result])
  const shown = Math.ceil((progress / 100) * steps.length)
  const { boxes, tubes } = useMemo(() => {
    const visible = steps.slice(0, shown)
    return { boxes: visible.flatMap((s) => s.boxes), tubes: visible.flatMap((s) => s.tubes) }
  }, [steps, shown])

  const { length, height, width } = result.container
  const dims = { L: length * S, H: height * S, W: width * S }

  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 p-3">
        {VIEWS.map(([key, label]) => (
          <button key={key} onClick={() => setView(key)}
            className={`rounded px-3 py-1 text-sm ${view === key ? 'bg-slate-900 text-white' : 'bg-slate-100 hover:bg-slate-200'}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="h-[460px]">
        <Canvas dpr={[1, 2]}>
          <color attach="background" args={['#f8fafc']} />
          <ambientLight intensity={1.1} />
          <directionalLight position={[8, 12, 6]} intensity={1.6} />
          <directionalLight position={[-6, 4, -8]} intensity={0.5} />
          <CameraRig key={`${view}-${result.container.label}`} view={view} {...dims} />
          <ContainerFrame {...dims} />
          <Instances items={boxes} />
          <Instances items={tubes} cylinder />
        </Canvas>
      </div>
      <div className="border-t border-slate-200 p-3">
        <label className="flex items-center gap-3 text-sm">
          <span className="whitespace-nowrap font-medium">Urutan muat</span>
          <input type="range" min="0" max="100" value={progress} className="w-full"
            onChange={(e) => setProgress(Number(e.target.value))} />
          <span className="w-28 whitespace-nowrap text-right tabular-nums">{progress}% ({shown}/{steps.length})</span>
        </label>
        <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
          {LEGEND.map(([key, text]) => (
            <span key={key} className="flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm" style={{ background: COLORS[key] }} />{text}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
