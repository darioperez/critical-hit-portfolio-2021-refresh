import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export interface MonolithState {
  pointerNdc: THREE.Vector2
  isHovered: boolean
  isLockedExploded: boolean
  scrollProgress: number
}

export interface CHMonolith {
  group: THREE.Group
  update: (dt: number, elapsed: number, state: MonolithState) => void
  dispose: () => void
}

interface VoxelSpec {
  col: number
  row: number
  explodeOffset: THREE.Vector3
  explodeRot: THREE.Euler
}

// Exact 15 occupied cells of the 5x5 geometric emblem from src/assets/brand/ch-mark.svg
const CH_CELLS: ReadonlyArray<readonly [number, number, number]> = [
  // Top-left C-hook (layer -1)
  [0, 0, -1],
  [1, 0, -1],
  [2, 0, -1],
  [0, 1, -1],
  [0, 2, -1],
  // Center diagonal slash (layer +1)
  [4, 0, 1],
  [3, 1, 1],
  [2, 2, 1],
  [1, 3, 1],
  [0, 4, 1],
  // Bottom-right J-hook (layer 0)
  [4, 2, 0],
  [4, 3, 0],
  [4, 4, 0],
  [2, 4, 0],
  [3, 4, 0],
]

const CELL_STEP = 0.82
const BLOCK_SIZE = 0.76

export function createCHMonolith(): CHMonolith {
  const rootGroup = new THREE.Group()
  const rigGroup = new THREE.Group()
  rootGroup.add(rigGroup)

  // Shared geometries for minimal draw overhead and clean disposal
  const blockGeo = new RoundedBoxGeometry(
    BLOCK_SIZE,
    BLOCK_SIZE,
    BLOCK_SIZE,
    4,
    0.085,
  )
  const outerBoxTemp = new THREE.BoxGeometry(0.775, 0.775, 0.775)
  const outerEdgesGeo = new THREE.EdgesGeometry(outerBoxTemp)
  outerBoxTemp.dispose()

  const coreBoxTemp = new THREE.BoxGeometry(0.46, 0.46, 0.46)
  const coreEdgesGeo = new THREE.EdgesGeometry(coreBoxTemp)
  coreBoxTemp.dispose()

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x111116,
    roughness: 0.34,
    metalness: 0.68,
    transparent: true,
    opacity: 1,
  })

  const outerWireMat = new THREE.LineBasicMaterial({
    color: 0xef3e4a,
    transparent: true,
    opacity: 0.2,
  })

  const coreWireMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
  })

  // Studio + cursor-tracking crimson lights attached to rootGroup so they move with anchor
  const ambientLight = new THREE.AmbientLight(0x2d2d36, 1.8)
  const coolRimLight = new THREE.DirectionalLight(0xe4e4f2, 2.4)
  coolRimLight.position.set(-4.5, 5.5, 4.5)

  const backRimLight = new THREE.DirectionalLight(0xffffff, 1.5)
  backRimLight.position.set(3.5, -4, -3.5)

  const crimsonKeyLight = new THREE.PointLight(0xef3e4a, 24, 15, 1.5)
  crimsonKeyLight.position.set(2.2, 1.6, 3.8)

  rootGroup.add(ambientLight, coolRimLight, backRimLight, crimsonKeyLight)

  const voxels: Array<{
    pivot: THREE.Group
    mesh: THREE.Mesh
    basePos: THREE.Vector3
    spec: VoxelSpec
  }> = []

  CH_CELLS.forEach(([col, row, layer], index) => {
    const basePos = new THREE.Vector3(
      (col - 2) * CELL_STEP,
      (2 - row) * CELL_STEP,
      0,
    )

    const radialX = (col - 2) * 0.24
    const radialY = (2 - row) * 0.24
    const zBase = layer === 1 ? 1.15 : layer === 0 ? 0.15 : -0.95
    const zJitter = ((index % 3) - 1) * 0.22

    const spec: VoxelSpec = {
      col,
      row,
      explodeOffset: new THREE.Vector3(radialX, radialY, zBase + zJitter),
      explodeRot: new THREE.Euler(
        (row - 2) * 0.08 + layer * 0.06,
        (col - 2) * 0.08 - layer * 0.06,
        layer * 0.1,
      ),
    }

    const pivot = new THREE.Group()
    pivot.position.copy(basePos)

    const mesh = new THREE.Mesh(blockGeo, obsidianMat)
    const outerEdges = new THREE.LineSegments(outerEdgesGeo, outerWireMat)
    const coreEdges = new THREE.LineSegments(coreEdgesGeo, coreWireMat)

    pivot.add(mesh, outerEdges, coreEdges)
    rigGroup.add(pivot)

    voxels.push({ pivot, mesh, basePos, spec })
  })

  // Subtle base isometric poise
  const baseTiltX = 0.16
  const baseTiltY = -0.28

  let explodeProgress = 0
  let currentRotX = baseTiltX
  let currentRotY = baseTiltY
  const smoothLightTarget = new THREE.Vector3(2.2, 1.6, 3.8)

  return {
    group: rootGroup,

    update(dt, elapsed, state) {
      const clampedDt = Math.min(dt, 0.05)
      const smooth = 1 - Math.exp(-8.5 * clampedDt)
      const explodeSmooth = 1 - Math.exp(-7.0 * clampedDt)

      const targetExplode = state.isLockedExploded
        ? 1
        : state.isHovered
          ? 0.42
          : 0
      explodeProgress += (targetExplode - explodeProgress) * explodeSmooth

      // Pointer parallax + scroll choreography
      const targetRotX =
        baseTiltX - state.pointerNdc.y * 0.26 + Math.sin(elapsed * 0.7) * 0.04
      const targetRotY =
        baseTiltY + state.pointerNdc.x * 0.34 + state.scrollProgress * 0.95

      currentRotX += (targetRotX - currentRotX) * smooth
      currentRotY += (targetRotY - currentRotY) * smooth

      rigGroup.rotation.set(currentRotX, currentRotY, 0)
      rigGroup.position.y =
        Math.sin(elapsed * 0.95) * 0.08 + state.scrollProgress * 0.55
      rigGroup.position.z = -state.scrollProgress * 1.4

      const scrollOpacity = THREE.MathUtils.clamp(
        1 - state.scrollProgress * 1.05,
        0,
        1,
      )
      obsidianMat.opacity =
        THREE.MathUtils.lerp(1, 0.74, explodeProgress) * scrollOpacity
      outerWireMat.opacity =
        THREE.MathUtils.lerp(0.2, 0.92, explodeProgress) * scrollOpacity
      coreWireMat.opacity =
        THREE.MathUtils.lerp(0, 0.65, explodeProgress) * scrollOpacity

      // Cursor-tracking crimson key light
      smoothLightTarget.set(
        state.pointerNdc.x * 3.8,
        state.pointerNdc.y * 3.0,
        3.6 + explodeProgress * 0.9,
      )
      crimsonKeyLight.position.lerp(smoothLightTarget, smooth)
      crimsonKeyLight.intensity = (22 + explodeProgress * 16) * scrollOpacity

      // Staggered Z-depth voxel blueprint separation
      for (const voxel of voxels) {
        voxel.pivot.position
          .copy(voxel.basePos)
          .addScaledVector(voxel.spec.explodeOffset, explodeProgress)
        voxel.pivot.rotation.set(
          voxel.spec.explodeRot.x * explodeProgress,
          voxel.spec.explodeRot.y * explodeProgress,
          voxel.spec.explodeRot.z * explodeProgress,
        )
      }
    },

    dispose() {
      blockGeo.dispose()
      outerEdgesGeo.dispose()
      coreEdgesGeo.dispose()
      obsidianMat.dispose()
      outerWireMat.dispose()
      coreWireMat.dispose()
    },
  }
}
