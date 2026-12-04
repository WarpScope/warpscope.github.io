import { RAIO_DO_AR_KM } from '../../../lib/atlas/arMedido';
import { TERRA_PROFUNDIDADE_FRAG } from './superficieShaders';

/**
 * A ALTURA DO LADRILHO (ETOPO 2022): metros = R·256 + G − 1000, num texel
 * de 514 com 1 de borda do vizinho — o uv do ladrilho (0…1) cai nos 512 do
 * meio, com o centro do texel na grade. A conta é linear em R e G, então a
 * interpolação da placa já é a altura interpolada.
 */
const GLSL_ALTURA_DO_LADRILHO = /* glsl */ `
uniform sampler2D uMapaAlturaDoLadrilho;
uniform vec4 uJanelaDaAltura;
uniform float uPesoDaAltura;  // 0..1: o chão sobe em 0,2 s; 0 sem ladrilho (o raio 1)
vec2 texelDaAltura(vec2 uv) { return (uv * 512.0 + 1.0) / 514.0; }
float alturaKmDoLadrilho(vec2 texel) {
  // nível 0 explícito: o dado não tem mips, e a leitura vale dentro de desvio no fragmento
  vec2 rg = textureLod(uMapaAlturaDoLadrilho, texel, 0.0).rg * 255.0;
  return (rg.r * 256.0 + rg.g - 1000.0) / 1000.0;
}`;

export const LADRILHO_VERT = /* glsl */ `
varying vec3 vLocal;
varying vec2 vUv;
varying vec2 vUvDaCor;
varying vec2 vUvDaNoite;
varying vec2 vUvDaAltura;
varying float vAlturaKm;
attribute float aSaia;
uniform vec4 uJanelaGeografica; // oeste, sul, largura, altura (rad)
uniform vec4 uJanelaDaCor;    // desvio uv, escala uv
uniform vec4 uJanelaDaNoite;
${GLSL_ALTURA_DO_LADRILHO}
void main() {
  const float PI = 3.141592653589793;
  float lon = uJanelaGeografica.x + uv.x * uJanelaGeografica.z;
  float lat = uJanelaGeografica.y + uv.y * uJanelaGeografica.w;
  float cosLat = cos(lat);
  // A convenção de direcaoDe e da SphereGeometry. O UV não dá a volta na costura.
  vec3 direcao = vec3(cosLat * cos(lon), sin(lat), -cosLat * sin(lon));
  vUvDaAltura = uv * uJanelaDaAltura.zw + uJanelaDaAltura.xy;
  // A mesma altura de qualquer distância (o padrão do ROCHOSO_VERT_RELEVO).
  vAlturaKm = uPesoDaAltura > 0.0 ? uPesoDaAltura * alturaKmDoLadrilho(texelDaAltura(vUvDaAltura)) : 0.0;
  // Escala real: o raio equatorial é 1. A saia desce 10 km abaixo do chão levantado.
  vLocal = direcao * (1.0 + vAlturaKm / ${RAIO_DO_AR_KM.toFixed(3)} - aSaia * 0.0016);
  vUv = vec2(lon / (2.0 * PI) + 0.5, lat / PI + 0.5);
  vUvDaCor = uv * uJanelaDaCor.zw + uJanelaDaCor.xy;
  vUvDaNoite = uv * uJanelaDaNoite.zw + uJanelaDaNoite.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vLocal, 1.0);
}
`;

/**
 * As trocas do fragmento da superfície funda, cada uma por uma âncora que
 * aparece uma vez só no texto de hoje (o teste confere): detalhe e fusão da
 * cor, noite, e o RELEVO 3D — a normal da mesma altura que levanta o vértice,
 * e o ar, o Sol que chega e a sombra das nuvens no ponto levantado.
 */
export const TROCAS_DO_LADRILHO: readonly (readonly [string, string])[] = [
  ['varying vec2 vUv;', /* glsl */ `varying vec2 vUv;
varying vec2 vUvDaCor;
varying vec2 vUvDaNoite;
varying vec2 vUvDaAltura;
varying float vAlturaKm;
uniform vec4 uJanelaGeografica;
uniform sampler2D uMapaLadrilho;
uniform sampler2D uMapaNoiteDoLadrilho;
uniform float uPassoDoGloboNoLadrilho;
uniform float uPesoDaCor;   // 0..1: fusão de 0,2 s quando o trecho sai da imagem inteira
uniform float uPesoDaNoite;${GLSL_ALTURA_DO_LADRILHO}`],
  // A nuvem no caminho do Sol parte do ponto levantado: o raio cruza a casca a r de |p|, não de 1.
  // O raio sai da altura do vértice, grampeada no Everest (a casca, a 9,57 km, fica sempre acima),
  // e não de |local|: com MSAA o fragmento fora do triângulo extrapola o local, e |p| > r dava NaN.
  ['  vec3 p = normSeguro(local);', '  vec3 p = normSeguro(local) * (1.0 + clamp(vAlturaKm, 0.0, 8.85) / RAIO_DO_AR_KM);'],
  ['  float t = -b + sqrt(b * b + r * r - 1.0);', '  float t = -b + sqrt(b * b + r * r - dot(p, p));'],
  ['  float hKm = (r - 1.0) * RAIO_DO_AR_KM;', '  float hKm = (r - length(p)) * RAIO_DO_AR_KM;'],
  // A luz das encostas sai da MESMA altura (diferença central de um texel, em km);
  // sem ladrilho de altura fica a normal do mapa inteiro, e a fusão passa de uma à outra.
  ['  float ndotlGeo = dot(n, uDirSolLocal);', /* glsl */ `  if (uPesoDaAltura > 0.0) {
    vec3 lesteDaAltura = vec3(n.z, 0.0, -n.x);
    float cosLat = length(lesteDaAltura);
    if (cosLat > 1.0e-4) {
      lesteDaAltura /= cosLat;
      vec3 norteDaAltura = cross(n, lesteDaAltura);
      vec2 texel = texelDaAltura(vUvDaAltura);
      const float UM_TEXEL = 1.0 / 514.0;
      float alturaLeste = alturaKmDoLadrilho(texel + vec2(UM_TEXEL, 0.0));
      float alturaOeste = alturaKmDoLadrilho(texel - vec2(UM_TEXEL, 0.0));
      float alturaNorte = alturaKmDoLadrilho(texel + vec2(0.0, UM_TEXEL));
      float alturaSul = alturaKmDoLadrilho(texel - vec2(0.0, UM_TEXEL));
      // o texel do ancestral, em km: a janela geográfica do ladrilho pelos 512 texels da janela dele
      vec2 texelKm = RAIO_DO_AR_KM * uJanelaGeografica.zw / (512.0 * uJanelaDaAltura.zw) * vec2(cosLat, 1.0);
      vec2 inclinacao = uRealceDoRelevo * vec2(alturaLeste - alturaOeste, alturaNorte - alturaSul) / (2.0 * texelKm);
      vec3 nDaAltura = normSeguro(n - lesteDaAltura * inclinacao.x - norteDaAltura * inclinacao.y);
      nRelevo = normSeguro(mix(nRelevo, nDaAltura, uPesoDaAltura));
    }
  }
  float ndotlGeo = dot(n, uDirSolLocal);`],
  ['vec3 albedo = texture2D(uMapaDia, vUv).rgb;', /* glsl */ `vec3 albedo = texture2D(uMapaDia, vUv).rgb;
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
  }`],
  ['transmitanciaDoSol(0.0, ndotlGeo)', 'transmitanciaDoSol(max(vAlturaKm, 0.0), ndotlGeo)'],
  // Só a fusão lê as duas noites; fora dela o custo é o de uma leitura.
  ['vec3 luzes = texture2D(uMapaNoite, vUv).rgb', /* glsl */ `vec3 noite;
  if (uPesoDaNoite <= 0.0) noite = texture2D(uMapaNoite, vUv).rgb;
  else if (uPesoDaNoite >= 1.0) noite = texture2D(uMapaNoiteDoLadrilho, vUvDaNoite).rgb;
  else noite = mix(texture2D(uMapaNoite, vUv).rgb, texture2D(uMapaNoiteDoLadrilho, vUvDaNoite).rgb, uPesoDaNoite);
  vec3 luzes = noite`],
  // O ar da câmera termina na esfera que passa pelo próprio ponto, não no raio 1.
  ['arAtePonto(uCamLocal * ESTICA, vLocal, 1.0, uDirSolLocal, vista)', 'arAtePonto(uCamLocal * ESTICA, vLocal, length(vLocal), uDirSolLocal, vista)'],
];

export const LADRILHO_FRAG = TROCAS_DO_LADRILHO.reduce(
  (texto, [ancora, troca]) => texto.replace(ancora, troca),
  TERRA_PROFUNDIDADE_FRAG,
);
