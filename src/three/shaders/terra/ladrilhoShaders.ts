import { TERRA_PROFUNDIDADE_FRAG } from './superficieShaders';

export const LADRILHO_VERT = /* glsl */ `
varying vec3 vLocal;
varying vec2 vUv;
varying vec2 vUvDaCor;
varying vec2 vUvDaNoite;
attribute float aSaia;
uniform vec4 uJanelaGeografica; // oeste, sul, largura, altura (rad)
uniform vec4 uJanelaDaCor;    // desvio uv, escala uv
uniform vec4 uJanelaDaNoite;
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
  vUvDaNoite = uv * uJanelaDaNoite.zw + uJanelaDaNoite.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vLocal, 1.0);
}
`;

export const LADRILHO_FRAG = TERRA_PROFUNDIDADE_FRAG
  .replace('varying vec2 vUv;', /* glsl */ `varying vec2 vUv;
varying vec2 vUvDaCor;
varying vec2 vUvDaNoite;
uniform sampler2D uMapaLadrilho;
uniform sampler2D uMapaNoiteDoLadrilho;
uniform float uPassoDoGloboNoLadrilho;
uniform float uPesoDaCor;   // 0..1: fusão de 0,2 s quando o trecho sai da imagem inteira
uniform float uPesoDaNoite;`)
  .replace('vec3 albedo = texture2D(uMapaDia, vUv).rgb;', /* glsl */ `vec3 albedo = texture2D(uMapaDia, vUv).rgb;
  if (uPassoDoGloboNoLadrilho > 0.0 && uPesoDaCor > 0.0) {
    vec2 gxDaCor = dFdx(vUvDaCor);
    vec2 gyDaCor = dFdy(vUvDaCor);
    vec2 pegadaX = vec2(max(uPassoDoGloboNoLadrilho, abs(gxDaCor.x) + abs(gyDaCor.x)), 0.0);
    vec2 pegadaY = vec2(0.0, max(uPassoDoGloboNoLadrilho, abs(gxDaCor.y) + abs(gyDaCor.y)));
    vec3 fino = texture2D(uMapaLadrilho, vUvDaCor).rgb;
    vec3 grosso = textureGrad(uMapaLadrilho, vUvDaCor, pegadaX, pegadaY).rgb;
    // Só a luminância (pesos do sRGB linear): a razão por canal ampliava o ruído de cor do JPEG.
    const vec3 PESOS_LUMA = vec3(0.2126, 0.7152, 0.0722);
    float detalhe = clamp((dot(fino, PESOS_LUMA) + 0.02) / (dot(grosso, PESOS_LUMA) + 0.02), 0.4, 2.2);
    albedo = clamp(albedo * mix(1.0, detalhe, uPesoDaCor), 0.0, 1.0);
  }`)
  // Só a fusão lê as duas noites; fora dela o custo é o de uma leitura.
  .replace('vec3 luzes = texture2D(uMapaNoite, vUv).rgb', /* glsl */ `vec3 noite;
  if (uPesoDaNoite <= 0.0) noite = texture2D(uMapaNoite, vUv).rgb;
  else if (uPesoDaNoite >= 1.0) noite = texture2D(uMapaNoiteDoLadrilho, vUvDaNoite).rgb;
  else noite = mix(texture2D(uMapaNoite, vUv).rgb, texture2D(uMapaNoiteDoLadrilho, vUvDaNoite).rgb, uPesoDaNoite);
  vec3 luzes = noite`);
