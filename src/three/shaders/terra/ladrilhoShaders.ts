import { TERRA_PROFUNDIDADE_FRAG } from './superficieShaders';

export const LADRILHO_VERT = /* glsl */ `
varying vec3 vLocal;
varying vec2 vUv;
varying vec2 vUvDaCor;
attribute float aSaia;
uniform vec4 uJanelaGeografica; // oeste, sul, largura, altura (rad)
uniform vec4 uJanelaDaCor;    // desvio uv, escala uv
void main() {
  const float PI = 3.141592653589793;
  float lon = uJanelaGeografica.x + uv.x * uJanelaGeografica.z;
  float lat = uJanelaGeografica.y + uv.y * uJanelaGeografica.w;
  float cosLat = cos(lat);
  // A convenção de direcaoDe e da SphereGeometry. O UV não dá a volta na costura.
  vec3 direcao = vec3(cosLat * cos(lon), sin(lat), -cosLat * sin(lon));
  vLocal = direcao * (1.0 - aSaia * 0.0016);
  vUv = vec2(lon / (2.0 * PI) + 0.5, lat / PI + 0.5);
  vUvDaCor = uv * uJanelaDaCor.zw + uJanelaDaCor.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vLocal, 1.0);
}
`;

export const LADRILHO_FRAG = TERRA_PROFUNDIDADE_FRAG
  .replace('varying vec2 vUv;', 'varying vec2 vUv;\nvarying vec2 vUvDaCor;')
  .replace('texture2D(uMapaDia, vUv).rgb', 'texture2D(uMapaDia, vUvDaCor).rgb');
