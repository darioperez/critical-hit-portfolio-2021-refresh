import * as THREE from 'three'

export type D20Theme = 'dark' | 'light'

export interface D20UpdateState {
  isHovered: boolean
  pointerNdc: THREE.Vector2
}

export interface D20MeshController {
  group: THREE.Group
  rollToFace: (
    faceNumber: number,
    impulse?: THREE.Vector2,
    onSettle?: (face: number) => void,
  ) => void
  applyDrag: (dx: number, dy: number) => void
  update: (dt: number, elapsed: number, state: D20UpdateState) => void
  dispose: () => void
  isRolling: () => boolean
}

// Exact 5x5 CH emblem cells from src/assets/brand/ch-mark.svg
const CH_CELLS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
  [0, 2],
  [4, 0],
  [3, 1],
  [2, 2],
  [1, 3],
  [0, 4],
  [4, 2],
  [4, 3],
  [4, 4],
  [2, 4],
  [3, 4],
]

const ATLAS_COLS = 4
const ATLAS_ROWS = 5
const TILE_SIZE = 256
const ATLAS_W = ATLAS_COLS * TILE_SIZE // 1024
const ATLAS_H = ATLAS_ROWS * TILE_SIZE // 1280

// Equilateral triangle vertices inside each 256x256 tile
const TRI_V0: readonly [number, number] = [26, 206]
const TRI_V1: readonly [number, number] = [230, 206]
const TRI_V2: readonly [number, number] = [128, 29.33]

function drawCHLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  const cell = size / 5
  const startX = cx - size / 2
  const startY = cy - size / 2

  ctx.fillStyle = color
  for (const [col, row] of CH_CELLS) {
    ctx.fillRect(
      startX + col * cell,
      startY + row * cell,
      cell + 0.4,
      cell + 0.4,
    )
  }
}

function createD20AtlasTextures(): {
  colorMap: THREE.CanvasTexture
  emissiveMap: THREE.CanvasTexture
} {
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = ATLAS_W
  colorCanvas.height = ATLAS_H
  const cCtx = colorCanvas.getContext('2d')!

  const emissiveCanvas = document.createElement('canvas')
  emissiveCanvas.width = ATLAS_W
  emissiveCanvas.height = ATLAS_H
  const eCtx = emissiveCanvas.getContext('2d')!

  // Base fills
  cCtx.fillStyle = '#121218'
  cCtx.fillRect(0, 0, ATLAS_W, ATLAS_H)

  eCtx.fillStyle = '#000000'
  eCtx.fillRect(0, 0, ATLAS_W, ATLAS_H)

  for (let faceIdx = 0; faceIdx < 20; faceIdx++) {
    const faceNum = faceIdx + 1
    const col = faceIdx % ATLAS_COLS
    const row = Math.floor(faceIdx / ATLAS_COLS)
    const ox = col * TILE_SIZE
    const oy = row * TILE_SIZE

    // Subtle facet vignette shading inside tile
    const grad = cCtx.createRadialGradient(
      ox + 128,
      oy + 147,
      12,
      ox + 128,
      oy + 147,
      130,
    )
    if (faceNum === 20) {
      grad.addColorStop(0, '#1e1116')
      grad.addColorStop(1, '#101016')
    } else {
      grad.addColorStop(0, '#191922')
      grad.addColorStop(1, '#101016')
    }
    cCtx.fillStyle = grad
    cCtx.fillRect(ox, oy, TILE_SIZE, TILE_SIZE)

    const cx = ox + 128
    const cy = oy + 147

    if (faceNum === 20) {
      // Nat 20 = Custom 5x5 geometric CH emblem in glowing crimson
      drawCHLogo(cCtx, cx, cy, 62, '#EF3E4A')
      drawCHLogo(eCtx, cx, cy, 62, '#EF3E4A')
    } else {
      const label = String(faceNum)
      cCtx.font = '700 56px Inter, ui-sans-serif, system-ui, sans-serif'
      cCtx.textAlign = 'center'
      cCtx.textBaseline = 'middle'
      cCtx.fillStyle = '#E4E4E7'
      cCtx.fillText(label, cx, cy)

      eCtx.font = '700 56px Inter, ui-sans-serif, system-ui, sans-serif'
      eCtx.textAlign = 'center'
      eCtx.textBaseline = 'middle'
      eCtx.fillStyle = '#381217'
      eCtx.fillText(label, cx, cy)

      // Orientation dot under 6 and 9
      if (faceNum === 6 || faceNum === 9) {
        cCtx.fillStyle = '#EF3E4A'
        cCtx.beginPath()
        cCtx.arc(cx, cy + 36, 4, 0, Math.PI * 2)
        cCtx.fill()

        eCtx.fillStyle = '#5c1820'
        eCtx.beginPath()
        eCtx.arc(cx, cy + 36, 4, 0, Math.PI * 2)
        eCtx.fill()
      }
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas)
  colorMap.colorSpace = THREE.SRGBColorSpace
  colorMap.anisotropy = 4
  colorMap.needsUpdate = true

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas)
  emissiveMap.colorSpace = THREE.SRGBColorSpace
  emissiveMap.anisotropy = 4
  emissiveMap.needsUpdate = true

  return { colorMap, emissiveMap }
}

export function createD20Mesh(theme: D20Theme): D20MeshController {
  const rootGroup = new THREE.Group()
  const floatGroup = new THREE.Group()
  const diePivot = new THREE.Group()
  floatGroup.add(diePivot)
  rootGroup.add(floatGroup)

  const rawGeo = new THREE.IcosahedronGeometry(1.18, 0)
  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo
  if (rawGeo !== geo) {
    rawGeo.dispose()
  }

  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute
  const uvArray = new Float32Array(posAttr.count * 2)
  const faceQuats: THREE.Quaternion[] = []

  const v0 = new THREE.Vector3()
  const v1 = new THREE.Vector3()
  const v2 = new THREE.Vector3()
  const centroid = new THREE.Vector3()
  const uAxis = new THREE.Vector3()
  const vAxis = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const basis = new THREE.Matrix4()

  const tileToUv = (
    col: number,
    row: number,
    pt: readonly [number, number],
  ): [number, number] => [
    (col * TILE_SIZE + pt[0]) / ATLAS_W,
    1 - (row * TILE_SIZE + pt[1]) / ATLAS_H,
  ]

  for (let f = 0; f < 20; f++) {
    const i0 = f * 3
    const i1 = f * 3 + 1
    const i2 = f * 3 + 2

    v0.fromBufferAttribute(posAttr, i0)
    v1.fromBufferAttribute(posAttr, i1)
    v2.fromBufferAttribute(posAttr, i2)

    centroid.copy(v0).add(v1).add(v2).divideScalar(3)
    uAxis.subVectors(v1, v0).normalize()
    normal.subVectors(v2, v0).crossVectors(uAxis, normal)

    // Ensure normal points outward from origin
    normal.subVectors(v2, v0)
    normal.crossVectors(uAxis, normal).normalize()
    if (normal.dot(centroid) < 0) {
      normal.negate()
    }

    // Orthonormal vAxis pointing from v0-v1 base toward v2 apex
    vAxis.crossVectors(normal, uAxis).normalize()

    // Rotation mapping face local frame [uAxis, vAxis, normal] -> [+X, +Y, +Z]
    basis.makeBasis(uAxis, vAxis, normal).transpose()
    faceQuats.push(new THREE.Quaternion().setFromRotationMatrix(basis))

    const col = f % ATLAS_COLS
    const row = Math.floor(f / ATLAS_COLS)
    const [u0, vUv0] = tileToUv(col, row, TRI_V0)
    const [u1, vUv1] = tileToUv(col, row, TRI_V1)
    const [u2, vUv2] = tileToUv(col, row, TRI_V2)

    uvArray[i0 * 2] = u0
    uvArray[i0 * 2 + 1] = vUv0
    uvArray[i1 * 2] = u1
    uvArray[i1 * 2 + 1] = vUv1
    uvArray[i2 * 2] = u2
    uvArray[i2 * 2 + 1] = vUv2
  }

  geo.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2))
  geo.computeVertexNormals()

  const { colorMap, emissiveMap } = createD20AtlasTextures()

  const dieMaterial = new THREE.MeshStandardMaterial({
    map: colorMap,
    emissiveMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.4,
    roughness: 0.36,
    metalness: 0.56,
  })

  const dieMesh = new THREE.Mesh(geo, dieMaterial)

  const edgesGeo = new THREE.EdgesGeometry(geo, 1)
  const baseEdgeOpacity = theme === 'dark' ? 0.58 : 0.72
  const edgesMat = new THREE.LineBasicMaterial({
    color: theme === 'dark' ? 0xef3e4a : 0xcb252f,
    transparent: true,
    opacity: baseEdgeOpacity,
  })
  const edgesMesh = new THREE.LineSegments(edgesGeo, edgesMat)

  diePivot.add(dieMesh, edgesMesh)

  // Lighting tailored for both dark obsidian CTA and light warm-stone NextProject
  const ambientLight = new THREE.AmbientLight(
    0x3a3a46,
    theme === 'dark' ? 1.8 : 2.3,
  )
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
  keyLight.position.set(-3, 4.5, 5)

  const backRimLight = new THREE.DirectionalLight(0xd4d4e8, 1.5)
  backRimLight.position.set(3.5, -3.5, -3)

  const crimsonLight = new THREE.PointLight(0xef3e4a, 14, 12, 1.5)
  crimsonLight.position.set(1.8, 1.5, 3.2)

  rootGroup.add(ambientLight, keyLight, backRimLight, crimsonLight)

  // Start resting gently tilted showing face 20 (CH Logo)
  const nat20Quat = faceQuats[19].clone()
  const restTilt = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(0.14, -0.18, 0.05),
  )
  diePivot.quaternion.copy(restTilt).multiply(nat20Quat)

  // Roll state
  let rolling = false
  let rollProgress = 0
  const rollDuration = 0.95
  let rolledFace = 20
  let activeSettleCallback: ((face: number) => void) | undefined
  const rollStartQuat = new THREE.Quaternion()
  const rollTargetQuat = new THREE.Quaternion()
  const rollSpinAxis = new THREE.Vector3(1, 1, 0.4).normalize()
  const spinQuat = new THREE.Quaternion()
  const slerpQuat = new THREE.Quaternion()
  let rollTurns = 3 * Math.PI * 2

  let critGlow = 0
  let hoverBlend = 0
  const lightTarget = new THREE.Vector3(1.8, 1.5, 3.2)
  const dragQuatX = new THREE.Quaternion()
  const dragQuatY = new THREE.Quaternion()
  const axisX = new THREE.Vector3(1, 0, 0)
  const axisY = new THREE.Vector3(0, 1, 0)

  return {
    group: rootGroup,

    isRolling: () => rolling,

    applyDrag(dx, dy) {
      if (rolling) return
      dragQuatY.setFromAxisAngle(axisY, dx * 0.012)
      dragQuatX.setFromAxisAngle(axisX, dy * 0.012)
      diePivot.quaternion
        .premultiply(dragQuatY)
        .premultiply(dragQuatX)
        .normalize()
    },

    rollToFace(faceNumber, impulse, onSettle) {
      const clampedFace = Math.max(1, Math.min(20, Math.round(faceNumber)))
      rolledFace = clampedFace
      activeSettleCallback = onSettle

      rollStartQuat.copy(diePivot.quaternion).normalize()
      rollTargetQuat.copy(faceQuats[clampedFace - 1])

      if (impulse && impulse.lengthSq() > 0.001) {
        rollSpinAxis
          .set(-impulse.y, impulse.x, (Math.random() - 0.5) * 0.6)
          .normalize()
      } else {
        rollSpinAxis
          .set(
            (Math.random() - 0.5) * 1.6,
            (Math.random() - 0.5) * 1.6,
            (Math.random() - 0.5) * 0.8,
          )
          .normalize()
        if (rollSpinAxis.lengthSq() < 0.05) {
          rollSpinAxis.set(0.6, 0.8, 0.2).normalize()
        }
      }

      rollTurns = (Math.random() > 0.5 ? 3 : 2) * Math.PI * 2
      rollProgress = 0
      rolling = true
    },

    update(dt, elapsed, state) {
      const clampedDt = Math.min(dt, 0.05)
      const smooth = 1 - Math.exp(-8 * clampedDt)

      hoverBlend += ((state.isHovered ? 1 : 0) - hoverBlend) * smooth
      critGlow *= Math.exp(-2.4 * clampedDt)

      if (rolling) {
        rollProgress = Math.min(rollProgress + clampedDt / rollDuration, 1)
        const eased = 1 - Math.pow(1 - rollProgress, 3)

        slerpQuat.slerpQuaternions(rollStartQuat, rollTargetQuat, eased)
        const remainingAngle = rollTurns * (1 - eased)
        spinQuat.setFromAxisAngle(rollSpinAxis, remainingAngle)
        diePivot.quaternion.copy(spinQuat).multiply(slerpQuat).normalize()

        if (rollProgress >= 1) {
          rolling = false
          diePivot.quaternion.copy(rollTargetQuat)
          if (rolledFace === 20) {
            critGlow = 1
          }
          activeSettleCallback?.(rolledFace)
          activeSettleCallback = undefined
        }
      }

      // Subtle levitation + hover scale + crit glow response
      floatGroup.position.y = Math.sin(elapsed * 1.4) * 0.045
      floatGroup.rotation.y = rolling ? 0 : state.pointerNdc.x * 0.14
      floatGroup.rotation.x = rolling ? 0 : -state.pointerNdc.y * 0.14

      const targetScale = 1 + hoverBlend * 0.055 + critGlow * 0.06
      floatGroup.scale.setScalar(targetScale)

      edgesMat.opacity = Math.min(
        baseEdgeOpacity + hoverBlend * 0.22 + critGlow * 0.4,
        1,
      )
      dieMaterial.emissiveIntensity = 0.38 + hoverBlend * 0.2 + critGlow * 0.95

      lightTarget.set(
        state.pointerNdc.x * 2.6 + 0.8,
        state.pointerNdc.y * 2.2 + 0.8,
        3.2,
      )
      crimsonLight.position.lerp(lightTarget, smooth)
      crimsonLight.intensity = 14 + hoverBlend * 8 + critGlow * 28
    },

    dispose() {
      geo.dispose()
      edgesGeo.dispose()
      colorMap.dispose()
      emissiveMap.dispose()
      dieMaterial.dispose()
      edgesMat.dispose()
    },
  }
}
