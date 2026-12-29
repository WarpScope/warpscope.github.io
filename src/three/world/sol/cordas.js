// atmosphere/cordas.js — a CORDA DE FLUXO de cada região ativa: o filamento
// quieto deitado na linha neutra entre as manchas e, quando a região solta uma
// ejeção, a proeminência que sobe. É a MESMA malha nos dois papéis: nada é
// trocado no lançamento, só a altura do ápice anda (a cinemática de `cme.js`).

import * as THREE from 'three';

export function createCordas(ctx){
  var TP = ctx.TP, SUN_RADIUS = ctx.SUN_RADIUS, pairStates = ctx.pairStates;
  var N = pairStates.length, FIOS = TP.fios, SEG = TP.fseg, LADOS = 5;
  // a forma (pés, seno e cosseno do meio-ângulo) é a da casca: `cme.js`
  var PE = ctx.formaDaCorda.PE, SEN = ctx.formaDaCorda.SEN, COS = ctx.formaDaCorda.COS;
  var FUNDO = 0.97, H0 = ctx.apiceDaCorda(0);
  var A0 = 0.012;          // raio da corda quieta (~8 mil km), em raios da estrela
  var REFAZ = 9;           // s até o filamento se refazer depois de ir embora

  function vetores(){ var v = []; for (var i = 0; i < N; i++) v.push(new THREE.Vector4()); return v; }
  var uN = vetores(), uT = vetores(), uG = vetores(), uF = vetores(), uL = vetores();
  var uniforms = {
    uTime: { value: 0 },
    uWorldFade: { value: 1 },            // o peso da lei: `stellarBody.ts`
    uRes: ctx.loopUniforms.uRes,
    uN: { value: uN },                   // xyz = centro da região, w = altura do ápice
    uT: { value: uT },                   // xyz = eixo na linha neutra, w = giro do topo
    uG: { value: uG },                   // centro do arco, raio, meio arco, meio comprimento
    uF: { value: uF },                   // raio da corda, torção, espessura óptica, escoamento
    uL: { value: uL }                    // x = brilho, y = quão branco
  };

  // o tubo de um fio: (posição ao longo, giro em volta), repetido por instância
  var base = new Float32Array((SEG + 1)*LADOS*3), idx = new Uint16Array(SEG*LADOS*6), o = 0;
  for (var s = 0; s <= SEG; s++) for (var k = 0; k < LADOS; k++){
    var v = s*LADOS + k, g = k/LADOS*Math.PI*2, k1 = s*LADOS + (k + 1) % LADOS;
    base[v*3] = 2*s/SEG - 1; base[v*3+1] = Math.cos(g); base[v*3+2] = Math.sin(g);
    if (s === SEG) continue;
    idx[o++] = v; idx[o++] = k1; idx[o++] = v + LADOS;
    idx[o++] = k1; idx[o++] = k1 + LADOS; idx[o++] = v + LADOS;
  }
  var geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(base, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.instanceCount = N*FIOS;
  // cada fio: fase em volta do eixo, distância dele (mais densos no miolo), semente e
  // espessura; e o trecho que ele ocupa. Espalhados por razão áurea, sem sorteio
  var fio = new Float32Array(N*FIOS*4), trecho = new Float32Array(N*FIOS*3);
  for (var c = 0; c < N; c++) for (var f = 0; f < FIOS; f++){
    var n = c*FIOS + f, h1 = (n*0.754877666) % 1, h2 = (n*0.569840296) % 1;
    fio[n*4] = f*2.39996; fio[n*4+1] = Math.pow((f + 0.5)/FIOS, 0.7);
    fio[n*4+2] = n*7.31; fio[n*4+3] = 0.5 + 1.1*h1*h1;
    trecho[n*3] = c; trecho[n*3+1] = (h2 - 0.5)*1.1; trecho[n*3+2] = 0.35 + 0.45*h1;
  }
  geo.setAttribute('aFio', new THREE.InstancedBufferAttribute(fio, 4));
  geo.setAttribute('aTrecho', new THREE.InstancedBufferAttribute(trecho, 3));

  var material = new THREE.ShaderMaterial({
    uniforms: uniforms,
    vertexShader: [
      'attribute vec4 aFio;',
      'attribute vec3 aTrecho;',
      'uniform vec2 uRes;',
      'uniform vec4 uN[' + N + '];',
      'uniform vec4 uT[' + N + '];',
      'uniform vec4 uG[' + N + '];',
      'uniform vec4 uF[' + N + '];',
      'uniform vec4 uL[' + N + '];',
      'varying float vX;',
      'varying float vNV;',
      'varying float vTV;',
      'varying float vTau;',
      'varying float vSemente;',
      'varying float vEscoa;',
      'varying vec2 vLuz;',
      'varying vec2 vManso;',
      // o fio em x (−1 e +1 nos pés, 0 no ápice), em raios da estrela
      'vec3 oFio(float x, vec4 cN, vec4 cT, vec4 cG, vec4 cF){',
      '  float lado = x < 0.0 ? -1.0 : 1.0;',
      '  float u = abs(x)*cG.w;',
      '  vec2 p, fora;',             // (para cima, ao longo da linha neutra)
      '  if (u < cG.z){',
      '    float a = u/cG.y;',
      '    fora = vec2(cos(a), sin(a));',
      '    p = vec2(cG.x, 0.0) + cG.y*fora;',
      '  } else {',
      '    fora = vec2(-' + SEN.toFixed(6) + ', ' + COS.toFixed(6) + ');',
      '    p = vec2(' + COS.toFixed(6) + ', ' + SEN.toFixed(6) + ')*(cG.x*' + COS.toFixed(6) + ' - (u - cG.z));',
      '  }',
      // o PÉ não sai do lugar: perto da superfície a perna converge para ele
      '  float r = length(p);',
      '  float alto = max(cN.w - 1.0, 0.01);',
      '  float w = mix(' + PE.toFixed(4) + ', atan(p.y, p.x), smoothstep(0.0, 0.95*alto, r - 1.0));',
      '  p = r*vec2(cos(w), lado*sin(w));',
      '  fora.y *= lado;',
      // o topo gira ao subir; os pés, presos, não giram
      '  float sobe = smoothstep(0.0, 1.0, (r - 1.0)/alto);',
      '  float g = cT.w*sobe;',
      '  vec3 b0 = cross(cN.xyz, cT.xyz);',
      '  vec3 t = cos(g)*cT.xyz + sin(g)*b0;',
      '  vec3 b = cos(g)*b0 - sin(g)*cT.xyz;',
      // quieta, a corda é um filamento: afina nas pontas e serpenteia, cada
      // região do seu jeito; subindo, o campo a estica e ela vira o arco limpo
      '  float quieta = max(1.0 - 3.0*cF.w, 0.0), sua = dot(cN.xyz, vec3(17.0, 29.0, 11.0));',
      '  float q = aFio.y*cF.x*mix(0.4, 1.0, sobe)*mix(1.0, 1.25 - 0.95*x*x, quieta);',
      '  float volta = aFio.x + cF.y*x + 0.35*sin(x*4.0 + aFio.z);',
      // a linha neutra não é reta: um S (invertido no norte) e um serpentear
      // miúdo; e um fio em cada cinco é farpa, sai do eixo e desce ao lado
      '  float serpe = 0.016*sign(cF.y)*sin(3.1416*x) + 0.0045*sin(x*9.0 + cN.x*17.0);',
      '  serpe += quieta*(0.018*sign(cF.y)*sin(3.1416*x) + 0.030*sin(sua)*(x*x - 0.3) + 0.013*sin(x*5.3 + sua*1.7) + 0.006*sin(x*14.0 + sua*2.9));',
      '  float solta = x - aTrecho.y;',
      '  serpe += (fract(aFio.z*0.618) > 0.8 ? 0.11 : 0.0)*(fract(aFio.z*0.37) > 0.5 ? 1.0 : -1.0)*max(solta, 0.0)*max(solta, 0.0)*quieta;',
      '  return p.x*cN.xyz + p.y*t + serpe*b + q*(cos(volta)*(fora.x*cN.xyz + fora.y*t) + sin(volta)*b);',
      '}',
      'void main(){',
      '  int c = int(aTrecho.x + 0.5);',
      '  vec4 cN = uN[c], cT = uT[c], cG = uG[c], cF = uF[c];',
      '  float x = position.x;',
      '  vec3 P = oFio(x, cN, cT, cG, cF);',
      '  vec3 T = normalize(oFio(x + 0.01, cN, cT, cG, cF) - oFio(x - 0.01, cN, cT, cG, cF));',
      '  vec3 n1 = P - T*dot(P, T);',
      '  n1 /= max(length(n1), 1e-4);',
      '  vec3 fora = position.y*n1 + position.z*cross(T, n1);',
      // o raio do fio em pixels, com piso de 1: abaixo dele a luz vira véu.
      // A escala da malha entra na conta (o Sol real mede ~1e-8 pc)
      '  float escala = length(vec3(modelViewMatrix[0]));',
      '  vec3 olho = (modelViewMatrix * vec4(P*' + SUN_RADIUS.toFixed(4) + ', 1.0)).xyz;',
      '  float porUnidade = 0.5*uRes.y*projectionMatrix[1][1]*escala*' + SUN_RADIUS.toFixed(4) + '/max(-olho.z, 0.001*escala);',
      // o fio alarga com a corda e, no fim, se difunde: a mesma matéria num fio
      // mais largo e mais ralo, senão a corda solta lê como cabelo
      '  float difunde = 1.0 + 2.4*smoothstep(0.06, 0.18, cF.x);',
      '  float raio = (0.0006 + 0.058*cF.x)*aFio.w*difunde;',
      '  float px = raio*porUnidade;',
      '  float finura = max(1.0, 1.0/max(px, 1e-4));',
      '  vec3 p = (P + fora*(raio*finura))*' + SUN_RADIUS.toFixed(4) + ';',
      '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
      '  vec3 vista = normalize(mv.xyz/escala);',
      '  mat3 gira = mat3(modelViewMatrix)/escala;',
      '  vNV = -dot(normalize(gira*fora), vista);',
      '  vTV = dot(normalize(gira*T), vista);',
      // o trecho do fio: as pernas se enchem quando a matéria escorre
      '  float d = abs(x - aTrecho.y) - 3.0*cF.w;',
      '  vTau = cF.z/(finura*difunde) * (1.0 - smoothstep(0.6*aTrecho.z, aTrecho.z, d));',
      // os pés entram na superfície desbotando, sem ponta cortada
      '  vTau *= smoothstep(1.004, 1.022, length(P));',
      '  vX = x*cG.w;',
      '  vSemente = aFio.z;',
      '  vEscoa = cF.w;',
      '  vLuz = uL[c].xy;',
      '  vManso = vec2(max(1.0 - 3.0*cF.w, 0.0), dot(cN.xyz, vec3(17.0, 29.0, 11.0)));',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'uniform float uWorldFade;',
      'varying float vX;',
      'varying float vNV;',
      'varying float vTV;',
      'varying float vTau;',
      'varying float vSemente;',
      'varying float vEscoa;',
      'varying vec2 vLuz;',
      'varying vec2 vManso;',
      'float sorte(float i){ return fract(sin(i*127.1 + 311.7)*43758.5453); }',
      'float no(float x){ float i = floor(x), f = x - i; f = f*f*(3.0 - 2.0*f); return mix(sorte(i), sorte(i + 1.0), f); }',
      'void main(){',
      '  if (vTau < 0.003) discard;',
      '  float s2 = max(1.0 - vTV*vTV, 0.16);',
      '  float nv = max(vNV, 0.0);',
      '  float coluna = min(nv*nv/s2, 1.0)/sqrt(s2);',
      // a matéria corre pelo fio nos dois sentidos (o contrafluxo que se vê
      // nos filamentos) e, na erupção, escorre do ápice para os pés
      '  float rumo = fract(vSemente*0.37) > 0.5 ? 1.0 : -1.0;',
      '  float m = no(vX*16.0 + rumo*uTime*0.35 + vSemente)*0.5 + no((abs(vX) - vEscoa)*6.0 + vSemente*1.7)*0.5;',
      '  float tau = vTau*coluna*(0.10 + 2.6*smoothstep(0.38, 0.85, m));',
      // a matéria do filamento quieto está em nós, com vãos por onde se vê o
      // disco: contínua de ponta a ponta, ela lia como uma fita
      '  float nos = smoothstep(0.30, 0.68, no(vX*30.0 + vManso.y + 0.6*sin(vSemente) + uTime*0.03));',
      '  tau *= mix(1.0, 0.10 + 1.15*nos, vManso.x);',
      '  float a = 1.0 - exp(-tau);',
      // UMA LEI para o disco e para o céu: fundo·e^-τ + S·(1 − e^-τ). O S é o
      // mesmo em todos os fios de uma corda na mesma altura dela (os nós claros
      // são da corda, não do fio), e por isso a ordem quase não importa
      '  vec3 S = mix(mix(vec3(1.0, 0.36, 0.12), vec3(0.84, 0.35, 0.05), vManso.x), vec3(1.25, 0.98, 0.72), vLuz.y)*vLuz.x',
      '    *(0.6 + 0.9*no(vX*3.5 + uTime*0.12));',
      '  gl_FragColor = vec4(S*a, a)*uWorldFade;',
      '}'
    ].join('\n'),
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    depthWrite: false,
    depthTest: true,
    side: THREE.FrontSide
  });
  var mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -0.4;   // depois da coroa, da casca da ejeção e da arcada fria
  mesh.visible = false;
  ctx.loopGroup.add(mesh);   // gira, inclina e achata com a superfície

  // o estado de cada corda: a moldura (viva; congelada enquanto ela voa) e a
  // hora em que a última foi embora
  var estados = [], voando = -1, vistos = ctx.cmeCount;
  for (var e = 0; e < N; e++) estados.push({
    n: new THREE.Vector3(0, 0, 1), t: new THREE.Vector3(1, 0, 0), p: new THREE.Vector3(), env: 0, nasce: 0, foi: -1e9
  });
  var suave = THREE.MathUtils.smoothstep;
  function updateCordas(peso){
    var i, st, ligada = Math.min(1, ctx.FPROM_K/0.55);
    if (!ctx.subToggle.prom || peso <= 0.01) ligada = 0;
    if (ctx.cmeCount !== vistos){
      vistos = ctx.cmeCount;
      var melhor = -2;
      for (i = 0; i < N; i++){
        var d = ctx.meioDoPar(pairStates[i], estados[i].n).dot(ctx.cmeDir);
        if (d > melhor){ melhor = d; voando = i; }
      }
      estados[voando].n.copy(ctx.cmeDir);
      estados[voando].t.copy(ctx.cmeAxis);
      estados[voando].nasce = estados[voando].env;
    }
    if (voando >= 0 && ctx.cmeT > 900){ estados[voando].foi = ctx.elapsed; voando = -1; }
    var algum = false;
    for (i = 0; i < N; i++){
      st = estados[i];
      var ps = pairStates[i], voa = i === voando, tv = voa ? ctx.cmeT : 0;
      if (!voa){ ctx.meioDoPar(ps, st.n); ctx.molduraDaPIL(st.n, st.p, st.t); }
      var vida = suave(Math.abs(ps.lead.w/ps.baseQ), 0.25, 0.55);
      st.env = voa ? Math.max(st.nasce, suave(tv, 0, 0.8)) : vida*suave(ctx.elapsed - st.foi, 0, REFAZ);
      var geom = ctx.cmeGeomAt(tv), H = ctx.apiceDaCorda(tv), sobe = H - H0;
      var esfria = voa ? Math.exp(-tv*0.45) : 0;
      var sul = st.n.y < 0 ? -1 : 1;
      // o clarão desta região aquece a corda, solte ela a ejeção ou não; o
      // clarão acende num quadro, a corda demora mais de um segundo
      var q = st.n.dot(ctx.surfFlareDir) > 0.995
        ? (ctx.flareEnvImp(ctx.surfFlareT)*1.6 + ctx.flareEnvGrad(ctx.surfFlareT)*0.5)*ctx.surfFlareAmp*suave(ctx.surfFlareT, 0, 1.4) : 0;
      var b = H/(1 + SEN), R = b*SEN, a = A0 + 0.12*sobe;
      var perna = b*COS > FUNDO, arco = perna ? Math.PI/2 + Math.asin(SEN)
        : Math.acos((FUNDO*FUNDO - b*b - R*R)/(2*b*R));
      uN[i].set(st.n.x, st.n.y, st.n.z, H);
      uT[i].set(st.t.x, st.t.y, st.t.z, ctx.giroDoTopo(st.n, tv));
      uG[i].set(b, R, R*arco, R*arco + (perna ? b*COS - FUNDO : 0));
      uF[i].set(a, sul*Math.PI*1.2, 1.5*ligada*st.env*peso*Math.pow(A0/a, 0.75)*geom.fo, 0.35*sobe);
      uL[i].set(0.18 + 0.34*q + (0.38*esfria)*suave(tv, 0, 1.4), Math.min(1, 0.45*q), 0, 0);
      if (uF[i].z > 0.003) algum = true;
    }
    mesh.visible = algum;
    uniforms.uTime.value = ctx.elapsed;
  }
  // O CARTÃO CEDE À CORDA: a mesma linha neutra não ganha dois filamentos. A
  // âncora sorteada fica onde caiu (nenhum sorteio muda); some só o desenho
  function cedeACorda(dir){
    var c = 1;
    for (var i = 0; i < N; i++){
      c = Math.min(c, 1 - estados[i].env*suave(estados[i].n.dot(dir), 0.93, 0.98));
    }
    return c;
  }
  ctx.cordaMesh = mesh; ctx.cordaUniforms = uniforms; ctx.cordaEstados = estados;
  ctx.updateCordas = updateCordas; ctx.cedeACorda = cedeACorda;
}
