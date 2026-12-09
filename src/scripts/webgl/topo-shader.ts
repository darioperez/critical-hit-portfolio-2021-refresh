import * as THREE from 'three'

export interface TopoBackground {
  mesh: THREE.Mesh
  update: (
    elapsed: number,
    pointerUv: THREE.Vector2,
    pointerVelocity: number,
    resolution: THREE.Vector2,
    scrollProgress: number,
  ) => void
  dispose: () => void
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uVelocity;
  uniform float uScroll;

  vec3 mod289(vec3 x) {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
  }

  vec2 mod289(vec2 x) {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
  }

  vec3 permute(vec3 x) {
    return mod289(((x * 34.0) + 1.0) * x);
  }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
      -0.577350269189626,
      0.024390243902439
    );

    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);

    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;

    i = mod289(i);
    vec3 p = permute(
      permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0)
    );

    vec3 m = max(
      0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)),
      0.0
    );
    m = m * m;
    m = m * m;

    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;

    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);

    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float terrainField(vec2 p, float t) {
    vec2 q = vec2(
      snoise(p * 1.15 + vec2(t * 0.045, -t * 0.03)),
      snoise(p * 1.15 + vec2(-t * 0.035 + 4.2, t * 0.04 + 1.7))
    );
    float base = snoise(p * 1.35 + q * 0.72 + vec2(0.0, t * 0.025));
    float detail = snoise(p * 2.8 - q * 0.35 - vec2(t * 0.02, 0.0)) * 0.25;
    return base + detail;
  }

  void main() {
    float aspect = max(uResolution.x / max(uResolution.y, 1.0), 0.5);
    vec2 centered = (vUv - 0.5) * vec2(aspect, 1.0);
    vec2 pointerCentered = (uPointer - 0.5) * vec2(aspect, 1.0);

    // Gentle cursor ripple distortion boosted by pointer velocity
    vec2 toCursor = centered - pointerCentered;
    float cursorDist = length(toCursor);
    float rippleRadius = smoothstep(0.65, 0.0, cursorDist);
    float rippleWave = sin(cursorDist * 14.0 - uTime * 3.0) * 0.035;
    vec2 warpedPos =
      centered +
      normalize(toCursor + 0.0001) * rippleRadius * (0.045 + uVelocity * 0.08 + rippleWave * uVelocity);

    float elevation = terrainField(warpedPos * 1.3, uTime);

    // Razor-thin anti-aliased contour isolines
    float density = 9.5;
    float scaled = elevation * density;
    float band = fract(scaled);
    float distToLine = min(band, 1.0 - band);
    float fw = max(fwidth(scaled), 0.012);
    float contour = 1.0 - smoothstep(0.0, fw * 1.35, distToLine);

    // Every 3rd contour is an index ridge
    float majorBand = fract(elevation * (density / 3.0));
    float majorDist = min(majorBand, 1.0 - majorBand);
    float majorFw = max(fwidth(elevation * (density / 3.0)), 0.008);
    float majorContour = 1.0 - smoothstep(0.0, majorFw * 1.6, majorDist);

    // Palette
    vec3 obsidian = vec3(0.0353, 0.0353, 0.0431); // #09090B
    vec3 valleyTint = vec3(0.062, 0.045, 0.052);
    vec3 crimson = vec3(0.796, 0.145, 0.184); // #CB252F
    vec3 crimsonBright = vec3(0.937, 0.243, 0.290); // #EF3E4A

    // Subtle elevation shading + crisp crimson isolines
    float shade = smoothstep(-0.85, 0.85, elevation);
    vec3 color = mix(obsidian, valleyTint, shade * 0.65);

    // Attenuate slightly behind left hero copy on wide viewports and soften on mobile
    float desktopMask = smoothstep(0.6, 1.2, aspect);
    float leftReadability = mix(1.0, smoothstep(0.08, 0.72, vUv.x) * 0.78 + 0.22, desktopMask);
    float mobileSoften = mix(0.62, 1.0, desktopMask);

    float cursorGlow = smoothstep(0.55, 0.0, cursorDist) * (0.45 + uVelocity * 0.7);
    float lineStrength = (contour * 0.22 + majorContour * 0.24) * leftReadability * mobileSoften;
    vec3 lineColor = mix(crimson, crimsonBright, majorContour * 0.55 + cursorGlow * 0.65);

    color += lineColor * lineStrength * (1.0 + cursorGlow * 1.15);
    color += crimson * cursorGlow * 0.05 * leftReadability;

    // Vignette & scroll fade into Crimson Disciplines band
    float vignette = smoothstep(1.15, 0.25, length(vUv - 0.5));
    color = mix(obsidian, color, vignette);
    color = mix(color, obsidian, clamp(uScroll * 0.65, 0.0, 0.65));

    gl_FragColor = vec4(color, 1.0);
  }
`

export function createTopoBackground(): TopoBackground {
  const geometry = new THREE.PlaneGeometry(2, 2)
  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uPointer: { value: new THREE.Vector2(0.65, 0.45) },
    uVelocity: { value: 0 },
    uScroll: { value: 0 },
  }

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms,
    depthTest: false,
    depthWrite: false,
  })

  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = -1

  return {
    mesh,
    update(elapsed, pointerUv, pointerVelocity, resolution, scrollProgress) {
      uniforms.uTime.value = elapsed
      uniforms.uPointer.value.copy(pointerUv)
      uniforms.uVelocity.value = pointerVelocity
      uniforms.uResolution.value.copy(resolution)
      uniforms.uScroll.value = scrollProgress
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
