import * as THREE from 'three'
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js'

const VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform sampler2D tDepth;
  uniform vec2 uTexel;
  uniform float uNear;
  uniform float uFar;
  uniform float uFocus;
  uniform float uAmount;
  varying vec2 vUv;

  // How out of focus a point is, from 0 to 1, given how far it is from the camera.
  float blur(vec2 uv) {
    float depth = texture2D(tDepth, uv).x;
    float distance = uNear * uFar / (uFar - depth * (uFar - uNear));
    return smoothstep(uFocus * 0.35, uFocus * 1.6 + 6.0, abs(distance - uFocus));
  }

  void main() {
    // A hairline in front of a far background can be given the background's depth. Taking the
    // sharpest reading nearby keeps such lines crisp instead of smearing them.
    float mine = min(
      blur(vUv),
      min(min(blur(vUv + vec2(uTexel.x, 0.0)), blur(vUv - vec2(uTexel.x, 0.0))), min(blur(vUv + vec2(0.0, uTexel.y)), blur(vUv - vec2(0.0, uTexel.y))))
    );
    float radius = mine * uAmount * 7.0;
    vec4 sum = texture2D(tDiffuse, vUv);
    float weight = 1.0;
    // Samples in a spiral. Ones that are themselves in focus count for little, so a sharp
    // object doesn't smear into the blurred background behind it.
    // Turning the spiral by a different amount at every pixel trades its pattern for fine grain.
    float turn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
    for (int i = 1; i <= 18; i++) {
      float n = float(i);
      float angle = n * 2.39996 + turn;
      vec2 at = vUv + vec2(cos(angle), sin(angle)) * sqrt(n / 18.0) * radius * uTexel;
      float w = 0.08 + blur(at);
      sum += texture2D(tDiffuse, at) * w;
      weight += w;
    }
    gl_FragColor = sum / weight;
  }
`

/**
 * Depth of field: whatever the camera is looking at stays sharp and the rest softens. It reads
 * the depth the scene was just drawn with, so it costs one extra full-screen pass and no
 * second drawing of the scene.
 */
export class FocusPass extends Pass {
  uniforms = {
    tDiffuse: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.Texture | null },
    uTexel: { value: new THREE.Vector2() },
    uNear: { value: 0.1 },
    uFar: { value: 100 },
    uFocus: { value: 8 },
    uAmount: { value: 0 },
  }
  private material = new THREE.ShaderMaterial({
    uniforms: this.uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    depthTest: false,
    depthWrite: false,
  })
  private quad = new FullScreenQuad(this.material)

  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    this.uniforms.tDiffuse.value = readBuffer.texture
    this.uniforms.tDepth.value = readBuffer.depthTexture
    this.uniforms.uTexel.value.set(1 / readBuffer.width, 1 / readBuffer.height)
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer)
    this.quad.render(renderer)
  }

  dispose() {
    this.material.dispose()
    this.quad.dispose()
  }
}
