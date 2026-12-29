// atmosphere/loops.js — loops coronais RK4 no MESMO campo de cargas +
// arcada pós-flare. Corpo movido verbatim; loopRand é stream próprio
// (1 draw no init em initLoopStates); refs de flares/perf adiadas via ctx.*.

import * as THREE from 'three';

export function createLoops(ctx){
  var scene = ctx.scene, renderer = ctx.renderer, TP = ctx.TP,
      knob = ctx.knob, SUN_RADIUS = ctx.SUN_RADIUS,
      lifeEnvelope = ctx.act.lifeEnvelope,
      pairStates = ctx.pairStates, charges = ctx.charges,
      coronaRaysUniforms = ctx.coronaRaysUniforms;
  // ---------------------------------------------------------------
  // FASE 1 — LOOPS CORONAIS: linhas de campo do MESMO modelo de cargas
  // (bFieldJS = espelho JS do BFIELD_GLSL/uCharges) traçadas por RK4 na
  // CPU e amortizadas como o bake fatiado (≤1 traço por frame; arcada
  // de flare ≤2). O traço vive no espaço do OBJETO e gira com a esfera.
  // Renderização: um único LineSegments aditivo com brilho HDR (o bloom
  // faz o glow) e envelope por loop via uniform array — zero alocações
  // por frame. Knob `loops` default 0 = frame idêntico ao baseline
  // (convenção LOOP-5); os slots de ARCADA PÓS-FLARE são reusados pelo
  // flare two-ribbon; `loops` é o master tanto dos loops ambientes quanto
  // das arcadas pós-flare, portanto zero não agenda rescaldo invisível.
  // ---------------------------------------------------------------
  ctx.LOOP_K = knob('loops');
  var LOOP_AMB = TP.loops, LOOP_ARC = TP.larc, LOOP_N = LOOP_AMB + LOOP_ARC;
  var LOOP_SEG = TP.lseg;
  // O ARCO É UM TUBO (28/12): cada ponto da linha central vira um ANEL de
  // LOOP_LADOS vértices em volta da tangente, com raio FIXO EM MUNDO e piso
  // de 1px na tela (longe continua fino). Antes era uma fita virada para a
  // câmera: onde o arco aponta para quem olha, o rumo dela na tela dá
  // meia-volta e a fita se torcia numa "estrelinha", e o pé acabava num
  // corte reto no ar. O tubo não tem lado a escolher, e o pé entra na
  // superfície (ver `writeLoopSlot`), que o recorta pelo depth.
  // Um único conjunto pré-alocado no tamanho máximo, nunca realocado; só
  // position/aTan/aNor mudam no re-traço.
  var LOOP_LADOS = 6;
  // E O ARCO É UM FEIXE: vários fios finos em volta da mesma linha de campo,
  // cada um com o seu brilho e a sua hora (o Hi-C e o TRACE os resolvem em
  // fios assim), juntos no pé e abertos no alto, como o campo se abre. É a
  // mesma malha repetida por instância; a luz total é a do tubo único de antes
  var LOOP_FEIXE = TP.feixe;
  var LOOP_VPTS = LOOP_SEG + 1;                       // pontos da linha central
  var LOOP_NV = LOOP_N * LOOP_VPTS * LOOP_LADOS;
  var loopPositions = new Float32Array(LOOP_NV * 3);
  var loopTanAttr = new Float32Array(LOOP_NV * 3);
  var loopNorAttr = new Float32Array(LOOP_NV * 3);
  var loopParamAttr = new Float32Array(LOOP_NV);
  var loopIdxAttr = new Float32Array(LOOP_NV);
  var loopRodaAttr = new Float32Array(LOOP_NV * 2);
  var loopIndex = new Uint16Array(LOOP_N * LOOP_SEG * LOOP_LADOS * 6);
  (function fillLoopStatics(){
    // aParam (0..1 ao longo do arco), aLoop (slot) e aRoda (cosseno e seno
    // do lugar no anel) são ESTÁTICOS; o índice (2 triângulos por face,
    // frente para fora) também
    var o = 0;
    for (var li = 0; li < LOOP_N; li++){
      for (var s = 0; s <= LOOP_SEG; s++){
        for (var k = 0; k < LOOP_LADOS; k++){
          var v = (li*LOOP_VPTS + s)*LOOP_LADOS + k;
          loopParamAttr[v] = s/LOOP_SEG;
          loopIdxAttr[v] = li;
          loopRodaAttr[v*2]     = Math.cos(k/LOOP_LADOS*Math.PI*2);
          loopRodaAttr[v*2 + 1] = Math.sin(k/LOOP_LADOS*Math.PI*2);
          if (s === LOOP_SEG) continue;
          var v1 = v - k + (k + 1) % LOOP_LADOS;
          loopIndex[o++] = v;  loopIndex[o++] = v1; loopIndex[o++] = v + LOOP_LADOS;
          loopIndex[o++] = v1; loopIndex[o++] = v1 + LOOP_LADOS; loopIndex[o++] = v + LOOP_LADOS;
        }
      }
    }
  })();
  var loopFioAttr = new Float32Array(LOOP_FEIXE * 3);   // lugar no feixe (2) e semente
  for (var fi = 0; fi < LOOP_FEIXE; fi++){
    var fr = Math.sqrt(fi/Math.max(1, LOOP_FEIXE - 1));
    loopFioAttr[fi*3] = fr*Math.cos(fi*2.39996); loopFioAttr[fi*3+1] = fr*Math.sin(fi*2.39996);
    loopFioAttr[fi*3+2] = (fi*0.754877666 + 0.31) % 1;
  }
  var loopGeo = new THREE.InstancedBufferGeometry();
  loopGeo.instanceCount = LOOP_FEIXE;
  loopGeo.setAttribute('aFio', new THREE.InstancedBufferAttribute(loopFioAttr, 3));
  loopGeo.setAttribute('position', new THREE.BufferAttribute(loopPositions, 3));
  loopGeo.setAttribute('aTan', new THREE.BufferAttribute(loopTanAttr, 3));
  loopGeo.setAttribute('aNor', new THREE.BufferAttribute(loopNorAttr, 3));
  loopGeo.setAttribute('aParam', new THREE.BufferAttribute(loopParamAttr, 1));
  loopGeo.setAttribute('aLoop', new THREE.BufferAttribute(loopIdxAttr, 1));
  loopGeo.setAttribute('aRoda', new THREE.BufferAttribute(loopRodaAttr, 2));
  loopGeo.setIndex(new THREE.BufferAttribute(loopIndex, 1));
  var loopEnvArr = new Float32Array(LOOP_N);   // intensidade final por loop
  var loopHotArr = new Float32Array(LOOP_N);   // 1 = recém-reconectado (branco)
  // FASE 4 (débito F1/F2/F3): peso de ABSORÇÃO por loop — só os slots
  // de arcada enchem, quando os laços pós-flare esfriam de aditivo
  // para escuro (em H-alfa a arcada fria absorve contra o disco)
  var loopCoolArr = new Float32Array(LOOP_N);
  var loopUniforms = {
    uTime: { value: 0 },
    uLoopEnv: { value: loopEnvArr },
    uLoopHot: { value: loopHotArr },
    uLoopCool: { value: loopCoolArr },
    // resolução do viewport (px) e raio do tubo em unidades de OBJETO
    // (~0.006 R☉; a régua do `w` é a de `cirurgiaDosArcos`)
    uRes: { value: new THREE.Vector2(2, 2) },
    uLoopW: { value: SUN_RADIUS * 0.0060 },
    // o rumo da linha neutra do clarão: por ele a arcada se abre em cortina
    uPil: { value: new THREE.Vector3() }
  };
  // o vertex dos DOIS materiais (emissão e absorção vestem o mesmo tubo)
  var LOOP_TUBO_ATTRS = [
    'attribute float aParam;',
    'attribute float aLoop;',
    'attribute vec2 aRoda;',
    'attribute vec3 aFio;',
    'attribute vec3 aTan;',
    'attribute vec3 aNor;',
    'uniform vec2 uRes;',
    'uniform float uLoopW;',
    'uniform vec3 uPil;',
    'uniform float uLoopCool[' + LOOP_N + '];',
    'varying float vParam;',
    'varying float vId;',
    'varying float vCool;',
    'varying float vFade;',
    'varying float vWide;',
    'varying float vNV;',
    'varying float vTV;',
    'varying float vDisco;',
    'varying float vFio;'
  ].join('\n');
  var LOOP_TUBO_MAIN = [
    '  vParam = aParam; vId = aLoop; vFio = fract(aFio.z + aLoop*0.618);',
    '  int li = int(aLoop + 0.5);',
    '  vCool = uLoopCool[li];',
    // cada fio tem a sua altura, a sua grossura (poucos grossos e ralos, que
    // leem como névoa entre os finos) e, na arcada, o seu lugar ao longo da
    // linha neutra: sem isso cada feixe lia como um gomo, todos iguais
    '  vec3 acaso = fract(aFio.z*vec3(3.71, 7.93, 5.17) + aLoop*vec3(0.383, 0.711, 0.547));',
    '  float grosso = mix(0.6, 2.6, acaso.y*acaso.y*acaso.y);',
    '  float arcada = step(' + (LOOP_AMB - 0.5).toFixed(1) + ', aLoop);',
    // o raio do tubo projetado para pixels, com PISO de 1px (longe ele
    // degenera na linha fina; o brilho sub-pixel vira fade de energia em
    // vFade, sem cintilar) e teto de 14px
    '  vec4 clipA = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
    '  float wA = max(clipA.w, 0.01);',
    '  float pxScale = 0.5 * uRes.y * projectionMatrix[1][1];',
    '  float rawPx = uLoopW * ' + Math.sqrt(1/LOOP_FEIXE).toFixed(4) + ' * grosso * pxScale / wA;',
    '  float wpx = clamp(rawPx, 1.0, 14.0);',
    '  vFade = clamp(rawPx / wpx, 0.02, 1.0) / grosso;',
    // vWide 0→1 conforme o tubo alarga na tela: o fragment usa para
    // AMORTECER o contraste do fluxo (que em 1px lia como cintilação
    // viva, mas num tubo largo vira "salsichas" de brilho)
    '  vWide = clamp((rawPx - 1.0)/13.0, 0.0, 1.0);',
    // (slot ainda sem traço: tudo zero, um ponto só, nada é desenhado)
    '  vec3 T = aTan / max(length(aTan), 1e-6);',
    '  vec3 fora = aRoda.x*aNor + aRoda.y*cross(T, aNor);',
    // o pé AFINA e se apaga rente à superfície: o campo aperta ali, e o arco
    // nasce da cromosfera em vez de acabar num corte
    '  float alt = length(position)/' + SUN_RADIUS.toFixed(4) + ' - 1.0;',
    '  float pe = smoothstep(0.0, 0.035, alt);',
    '  vFade *= smoothstep(0.0, 0.35, pe);',
    '  float rolo = (aParam - 0.5)*2.2 + aLoop;',
    '  vec2 lugar = mat2(cos(rolo), sin(rolo), -sin(rolo), cos(rolo)) * aFio.xy;',
    '  vec3 fio = position + (lugar.x*aNor + lugar.y*cross(T, aNor))*(uLoopW*mix(0.5, 1.0, pe)*(1.0 + 9.0*alt));',
    '  fio += position*(alt*(acaso.x - 0.5)*mix(0.35, 0.6, arcada));',
    '  fio += uPil*(arcada*(acaso.z - 0.5)*' + (SUN_RADIUS*0.034).toFixed(4) + ');',
    '  vec3 p = fio + fora * (max(wpx*mix(0.35, 1.0, pe), 1.0) * wA / pxScale);',
    '  vec3 vista = normalize((modelViewMatrix * vec4(p, 1.0)).xyz);',
    '  mat3 gira = mat3(modelViewMatrix);',
    '  vNV = -dot(normalize(gira * fora), vista);',
    '  vTV = dot(normalize(gira * T), vista);',
    // SOBRE O DISCO ou contra o céu: a menor distância da linha de visada
    // ao centro da estrela, em raios (o que está atrás o depth já tirou)
    '  float bRaio = length(cross(gira * p, vista)) / length(gira * vec3(' + SUN_RADIUS.toFixed(4) + ', 0.0, 0.0));',
    '  vDisco = 1.0 - smoothstep(0.92, 0.995, bRaio);',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);'
  ].join('\n');
  // A COLUNA de plasma que a visada atravessa num cilindro cheio: o perfil
  // (1 no eixo, 0 na borda) dividido pelo seno do ângulo com o eixo — onde o
  // arco aponta para quem olha a coluna é mais funda, e ele brilha mais. O
  // teto do alongamento é o da curvatura do próprio arco.
  var LOOP_COLUNA_GLSL = [
    'varying float vParam;',
    'varying float vId;',
    'varying float vCool;',
    'varying float vFade;',
    'varying float vWide;',
    'varying float vNV;',
    'varying float vTV;',
    'varying float vDisco;',
    'varying float vFio;',
    'float sorte(float i){ return fract(sin(i*127.1 + 311.7)*43758.5453); }',
    // A CHUVA CORONAL: gás que esfriou no alto do arco e cai pelos fios até os
    // pés, acelerando, em gotas curtas com rastro (Antolin 2012). Cada metade
    // de cada fio tem a sua vez, tirada do relógio: nada é guardado
    'float gota(float seg, float vez){',
    '  float s = abs(vParam - 0.5)*2.0;',
    // (inteiro: o valor interpolado treme na última casa, e o sorteio com ele)
    '  float quem = floor(vFio*997.0 + 0.5) + floor(vId + 0.5)*13.0 + step(0.5, vParam)*7.0;',
    '  float c = seg/3.6 + vez + sorte(quem)*9.0;',
    '  float n = floor(c), f = c - n;',
    '  float cai = step(0.42, sorte(quem + n*3.0 + vez*50.0));',
    '  float d = 0.10 + 1.0*f*f - s;',
    // a cabeça é macia, o rastro se rompe em grumos, e nenhuma gota é igual a outra
    '  float grumo = 0.62 + 0.38*sin(s*83.0 + quem*1.7)*sin(s*37.0 + quem);',
    '  return cai*(0.3 + 0.9*sorte(quem + n*5.0))*grumo*smoothstep(-0.06, 0.012, d)*exp(-max(d, 0.0)*mix(20.0, 7.0, f))*smoothstep(0.0, 0.2, f);',
    '}',
    // (mais fina que o fio: só o miolo dele)
    'float chuva(float seg){ float m = max(vNV, 0.0); m *= m; return (gota(seg, 0.0) + gota(seg, 0.47))*m*m; }',
    'float colunaDoTubo(){',
    '  float s2 = max(1.0 - vTV*vTV, 0.16);',
    '  float nv = max(vNV, 0.0);',
    '  return min(nv*nv/s2, 1.0) / sqrt(s2);',
    '}'
  ].join('\n');
  var loopMaterial = new THREE.ShaderMaterial({
    uniforms: loopUniforms,
    vertexShader: [
      LOOP_TUBO_ATTRS,
      // lookup do envelope no VERTEX shader (indexação dinâmica de
      // uniform é garantida lá, não no fragment em ES baixo)
      'uniform float uLoopEnv[' + LOOP_N + '];',
      'uniform float uLoopHot[' + LOOP_N + '];',
      'varying float vEnv;',
      'varying float vHot;',
      'void main(){',
      LOOP_TUBO_MAIN,
      '  vEnv = uLoopEnv[li];',
      '  vHot = uLoopHot[li];',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'varying float vEnv;',
      'varying float vHot;',
      LOOP_COLUNA_GLSL,
      'void main(){',
      '  if (vEnv + vCool < 0.002) discard;',
      // plasma escoando pelo tubo (condensação coronal): 2 harmônicas
      // incomensuráveis em sentidos opostos — vivo, sem período audível.
      // De perto (fita larga, vWide→1) o contraste do fluxo amortece:
      // o brilho pulsante que anima um fio de 1px quebraria a fita em
      // salsichas (visto no smoke ribbons-close da Fase 2)
      '  float fase = vId*7.31 + vFio*29.0;',
      '  float f1 = sin(vParam*18.85 - uTime*1.9 + fase);',
      '  float f2 = sin(vParam*40.84 + uTime*1.23 + fase*1.7);',
      '  float fAmp = 1.0 - 0.62*vWide;',
      '  float flow = 0.62 + (0.26*f1 + 0.14*f2)*fAmp;',
      // pés mais brilhantes (coluna emissiva mais densa na base, como
      // o "moss" das imagens TRACE/AIA)
      '  float foot = 1.0 - vParam*(1.0 - vParam)*2.0;',
      '  float bright = flow * (0.55 + 0.45*foot*foot);',
      // cada fio acende e apaga na sua hora, e nem todos têm a mesma temperatura
      '  float aceso = 0.35 + 1.3*vFio*vFio + 0.35*sin(uTime*0.5 + fase*2.3);',
      '  bright *= max(aceso, 0.08);',
      '  vec3 col = mix(vec3(1.0, 0.40, 0.12), vec3(1.0, 0.74, 0.40), clamp(flow*0.6 + 0.5*(vFio - 0.5), 0.0, 1.0));',
      // arcada recém-reconectada é quase branca e ESFRIA para a paleta
      '  col = mix(col, vec3(1.25, 1.05, 0.85), vHot);',
      // o arco que esfria deixa de brilhar SOBRE O DISCO na medida em que o
      // gêmeo de absorção o escurece; contra o céu ele segue em emissão
      '  float cede = 1.0 - vDisco*smoothstep(0.04, 0.55, vCool);',
      // a chuva: pouca nos arcos de todo dia, muita na arcada que esfria
      '  float muita = smoothstep(0.03, 0.45, vCool);',
      '  float cai = chuva(uTime) * (0.45*vEnv*(1.0 - vHot) + 1.1*muita) * (1.0 - 0.8*vDisco);',
      '  gl_FragColor = vec4((col*(bright*vEnv*cede) + vec3(1.0, 0.44, 0.17)*cai) * (colunaDoTubo()*vFade), 1.0);',
      '}'
    ].join('\n'),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,         // o disco OCULTA loops atrás do limbo
    side: THREE.FrontSide    // só a frente do tubo: a coluna já é a do cilindro todo
  });
  var loopMesh = new THREE.Mesh(loopGeo, loopMaterial);
  loopMesh.frustumCulled = false;   // posições mudam; a esfera de 2.2R sempre enquadra
  loopMesh.visible = false;
  // FASE 4 — ARCADA ESCURA pós-esfriamento (débito da F1): gêmeo de
  // ABSORÇÃO da fita, mesmo mecanismo multiplicativo dst*(1-src) do
  // fprom. Compartilha a MESMA geometria/buffers do loopMesh (zero
  // alocação nova por frame); o envelope vem de uLoopCool, que só os
  // slots de arcada enchem quando o laço esfria no fim do rescaldo.
  // renderOrder -0.5: multiplica DEPOIS da coroa (a arcada fria faz
  // silhueta contra a coroa também) e antes das emissões aditivas.
  var loopAbsUniforms = {
    uTime: { value: 0 },
    uLoopCool: loopUniforms.uLoopCool,
    // a tinta dos filamentos (o escuro deles e o da arcada fria são o mesmo
    // gás), pela curva viva: `stellarBody.ts`
    uTinta: ctx.tintaDosArcos,
    uRes: loopUniforms.uRes,
    uLoopW: loopUniforms.uLoopW,
    uPil: loopUniforms.uPil
  };
  var loopAbsMaterial = new THREE.ShaderMaterial({
    uniforms: loopAbsUniforms,
    vertexShader: [LOOP_TUBO_ATTRS, 'void main(){', LOOP_TUBO_MAIN, '}'].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'uniform vec3 uTinta;',
      LOOP_COLUNA_GLSL,
      'void main(){',
      '  if (vCool < 0.004) discard;',
      // miolo SÓLIDO (lição do painel F3: buracos até zero leem como
      // dithering) — o fluxo vira modulação suave, não gate
      '  float f1 = sin(vParam*18.85 - uTime*0.6 + vId*7.31);',
      '  float body = 0.72 + 0.18*f1;',
      // absorção de verdade: 1 - exp(-profundidade óptica); só sobre o
      // disco, pela MESMA máscara com que a emissão cede
      '  float tau = (2.0*body*(0.4 + 1.2*vFio) + 3.0*chuva(uTime)) * colunaDoTubo() * vCool;',
      '  gl_FragColor = vec4(uTinta * ((1.0 - exp(-tau)) * 0.70 * vFade * vDisco), 1.0);',
      '}'
    ].join('\n'),
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.OneMinusSrcColorFactor,
    depthWrite: false,
    depthTest: true,
    side: THREE.FrontSide
  });
  var loopAbsMesh = new THREE.Mesh(loopGeo, loopAbsMaterial);
  loopAbsMesh.frustumCulled = false;
  loopAbsMesh.visible = false;
  loopAbsMesh.renderOrder = -0.5;
  var loopGroup = new THREE.Group();
  loopGroup.add(loopMesh);
  loopGroup.add(loopAbsMesh);
  scene.add(loopGroup);

  // Traçador RK4 com passo de ARCO fixo sobre o campo unitário B/|B|
  // (o comprimento do passo independe de |B| — estável perto das
  // cargas). Scratch pré-alocado: zero alocações nos re-traços.
  var LOOP_TRACE_MAX = 176;
  var loopTraceBuf = new Float32Array((LOOP_TRACE_MAX + 1)*3);
  var loopTraceLen = new Float32Array(LOOP_TRACE_MAX + 1);
  var loopPtsBuf = new Float32Array((LOOP_SEG + 1)*3);
  var lk1 = [0,0,0], lk2 = [0,0,0], lk3 = [0,0,0], lk4 = [0,0,0];
  // PR5 (achado 6) — o retraço ambiente e as arcadas viraram JOBS
  // PERSISTENTES com orçamento por frame (por frame ≤1 sonda Euler OU
  // ≤1 RK4 fino, nunca ambos, nunca múltiplos RK4). Para o trabalho
  // fatiado casar BIT-A-BIT com o retraço síncrono da base, cada job
  // congela na CRIAÇÃO um SNAPSHOT imutável das cargas/pares (Float64,
  // precisão dupla exata) e o reusa em TODAS as sondas/traços — a moldura
  // de campo não escorrega entre frames. O sorteio do loopRand ocorre SÓ
  // na criação do candidato (pickLoopSeed); o RK4 reaproveita o candidato
  // guardado, sem draw novo.
  var CHG = charges.length, NPAIR = pairStates.length;
  var ambSnapChg = new Float64Array(CHG*4);      // cargas do job ambiente
  var ambSnapPair = new Float64Array(NPAIR*7);   // pares do job ambiente
  var arcSnapChg = new Float64Array(CHG*4);      // cargas do lote de arcada
  function snapshotChargesTo(dst){
    for (var i = 0; i < CHG; i++){
      var c = charges[i], o = i*4;
      dst[o] = c.x; dst[o+1] = c.y; dst[o+2] = c.z; dst[o+3] = c.w;
    }
  }
  function snapshotPairsTo(dst){
    for (var i = 0; i < NPAIR; i++){
      var ps = pairStates[i], o = i*7;
      dst[o]   = ps.lead.x; dst[o+1] = ps.lead.y; dst[o+2] = ps.lead.z; dst[o+3] = ps.lead.w;
      dst[o+4] = ps.foll.x; dst[o+5] = ps.foll.y; dst[o+6] = ps.foll.z;
    }
  }
  // avaliação do MESMO campo de bFieldJS (mesma ordem de soma, mesma
  // fórmula) sobre um snapshot Float64 do job — bit-idêntica ao
  // bFieldJS(vivo) enquanto o campo está estático (o regime do golden)
  var bfS = [0,0,0];
  function bFieldSnap(x, y, z, chg, out){
    var bx = 0, by = 0, bz = 0;
    for (var i = 0; i < chg.length; i += 4){
      var dx = x-chg[i], dy = y-chg[i+1], dz = z-chg[i+2];
      var r2 = dx*dx + dy*dy + dz*dz + 1e-3;
      var k = chg[i+3]/(r2*Math.sqrt(r2));
      bx += dx*k; by += dy*k; bz += dz*k;
    }
    out[0] = bx; out[1] = by; out[2] = bz;
  }
  function loopFieldDir(x, y, z, side, out, chg){
    bFieldSnap(x, y, z, chg, bfS);
    var m = Math.sqrt(bfS[0]*bfS[0] + bfS[1]*bfS[1] + bfS[2]*bfS[2]) + 1e-9;
    out[0] = bfS[0]/m*side; out[1] = bfS[1]/m*side; out[2] = bfS[2]/m*side;
  }
  var loopStats = { traces: 0, fails: 0, ms: 0, probes: 0, probeRej: 0, draws: 0 };
  // wrapper puro de contagem do loopRand (QA do padrão de consumo). Não
  // muda valor nem estado do PRNG. flares.js/setFlareFrame consomem
  // ctx.loopRand direto (não entram nesta conta; irrelevante ao golden
  // ambiente, capturado sem flares).
  var _loopRandRaw = ctx.loopRand;
  function loopRand(){ loopStats.draws++; return _loopRandRaw(); }
  // FASE 3 (débito F2 "semeador perdulário"): pré-validação da
  // TOPOLOGIA com uma sonda Euler grosseira (~11x mais barata que o
  // RK4 fino: 64 passos × 1 avaliação de campo vs 176 × 4) — a
  // rejeição de ~80% é dominada pela topologia do campo multi-carga
  // (linha aberta/apex fora da faixa), que a sonda enxerga. Margem no
  // apex em VALOR (±0.012/±0.15), não fração: a 1ª versão usava
  // minApex*0.88=0.911 < raio inicial 1.004 — nunca rejeitava nada
  // (medido: probes 80, probeRej 0, fails finos inalterados em 80%).
  function probeFieldLine(sx, sy, sz, minApex, maxApex, chg){
    var t0 = performance.now();
    var px = sx*1.004, py = sy*1.004, pz = sz*1.004;
    bFieldSnap(px, py, pz, chg, bfS);
    var side = (bfS[0]*px + bfS[1]*py + bfS[2]*pz) >= 0.0 ? 1.0 : -1.0;
    var h = 0.045, apex = 0, landed = false;
    for (var st = 0; st < 88; st++){
      loopFieldDir(px, py, pz, side, lk1, chg);
      px += lk1[0]*h; py += lk1[1]*h; pz += lk1[2]*h;
      var r = Math.sqrt(px*px + py*py + pz*pz);
      if (r > apex) apex = r;
      if (r < 1.001){ landed = true; break; }
      if (r > 2.3) break;
    }
    loopStats.probes++;
    loopStats.ms += performance.now() - t0;
    if (!landed || st < 2 || apex < minApex || apex > maxApex + 0.12){
      loopStats.probeRej++;
      return false;
    }
    return true;
  }
  // traça a linha de campo que passa por (sx,sy,sz) na direção que
  // SOBE; devolve o nº de pontos no scratch, 0 = inválida (linha
  // aberta/rasteira demais). [minApex, maxApex] distingue loops
  // ambientes (altos) de arcadas pós-flare — compactas POR FÍSICA: o
  // laço recém-reconectado nasce baixo, logo acima das fitas.
  function traceFieldLine(sx, sy, sz, minApex, maxApex, h, chg){
    var t0 = performance.now();
    var half = h*0.5, sixth = h/6.0;
    var px = sx*1.004, py = sy*1.004, pz = sz*1.004;
    bFieldSnap(px, py, pz, chg, bfS);
    var side = (bfS[0]*px + bfS[1]*py + bfS[2]*pz) >= 0.0 ? 1.0 : -1.0;
    var n = 0, apex = 0, landed = false;
    loopTraceBuf[0] = px; loopTraceBuf[1] = py; loopTraceBuf[2] = pz;
    loopTraceLen[0] = 0;
    for (var st = 0; st < LOOP_TRACE_MAX; st++){
      loopFieldDir(px, py, pz, side, lk1, chg);
      loopFieldDir(px + lk1[0]*half, py + lk1[1]*half, pz + lk1[2]*half, side, lk2, chg);
      loopFieldDir(px + lk2[0]*half, py + lk2[1]*half, pz + lk2[2]*half, side, lk3, chg);
      loopFieldDir(px + lk3[0]*h,    py + lk3[1]*h,    pz + lk3[2]*h,    side, lk4, chg);
      px += (lk1[0] + 2.0*(lk2[0] + lk3[0]) + lk4[0]) * sixth;
      py += (lk1[1] + 2.0*(lk2[1] + lk3[1]) + lk4[1]) * sixth;
      pz += (lk1[2] + 2.0*(lk2[2] + lk3[2]) + lk4[2]) * sixth;
      n++;
      loopTraceBuf[n*3] = px; loopTraceBuf[n*3+1] = py; loopTraceBuf[n*3+2] = pz;
      loopTraceLen[n] = loopTraceLen[n-1] + h;
      var r = Math.sqrt(px*px + py*py + pz*pz);
      if (r > apex) apex = r;
      if (r < 1.001){ landed = true; break; }   // pousou na outra polaridade
      if (r > 2.3) break;                        // linha ABERTA (polar): descarta
    }
    loopStats.ms += performance.now() - t0;
    loopStats.traces++;
    if (!landed || n < 8 || apex < minApex || apex > maxApex){
      loopStats.fails++;
      return 0;
    }
    return n + 1;
  }
  // reamostra o traço em LOOP_SEG+1 pontos EQUIDISTANTES em arco (a
  // fase do fluxo no shader precisa de param uniforme) e grava o slot
  // como pares de segmento, já em escala de mundo (SUN_RADIUS)
  function writeLoopSlot(slot, nPts){
    var total = loopTraceLen[nPts-1];
    var j = 0;
    for (var s = 0; s <= LOOP_SEG; s++){
      var target = total * s / LOOP_SEG;
      while (j < nPts - 2 && loopTraceLen[j+1] < target) j++;
      var l0 = loopTraceLen[j], l1 = loopTraceLen[j+1];
      var f = (l1 > l0) ? (target - l0)/(l1 - l0) : 0.0;
      loopPtsBuf[s*3]   = (loopTraceBuf[j*3]   + (loopTraceBuf[j*3+3] - loopTraceBuf[j*3])  *f) * SUN_RADIUS;
      loopPtsBuf[s*3+1] = (loopTraceBuf[j*3+1] + (loopTraceBuf[j*3+4] - loopTraceBuf[j*3+1])*f) * SUN_RADIUS;
      loopPtsBuf[s*3+2] = (loopTraceBuf[j*3+2] + (loopTraceBuf[j*3+5] - loopTraceBuf[j*3+2])*f) * SUN_RADIUS;
    }
    // os dois pés DESCEM para dentro da superfície: quem os recorta é o
    // depth da fotosfera, e não o fim da linha
    for (var e = 0; e <= LOOP_SEG*3; e += LOOP_SEG*3){
      var pe = 0.985*SUN_RADIUS / Math.sqrt(loopPtsBuf[e]*loopPtsBuf[e] + loopPtsBuf[e+1]*loopPtsBuf[e+1] + loopPtsBuf[e+2]*loopPtsBuf[e+2]);
      loopPtsBuf[e] *= pe; loopPtsBuf[e+1] *= pe; loopPtsBuf[e+2] *= pe;
    }
    // cada ponto central vira um anel; a tangente (diferença central dos
    // vizinhos) e uma normal TRANSPORTADA ao longo do arco (a do ponto
    // anterior sem a parte ao longo da tangente nova) vão juntas: o anel
    // não gira sozinho de um ponto para o outro
    var base = slot*LOOP_VPTS*LOOP_LADOS*3, nx = 0, ny = 0, nz = 0;
    for (var g = 0; g <= LOOP_SEG; g++){
      var p3 = g*3;
      var pn = (g < LOOP_SEG ? g + 1 : LOOP_SEG)*3;
      var pp = (g > 0 ? g - 1 : 0)*3;
      var tx = loopPtsBuf[pn]   - loopPtsBuf[pp];
      var ty = loopPtsBuf[pn+1] - loopPtsBuf[pp+1];
      var tz = loopPtsBuf[pn+2] - loopPtsBuf[pp+2];
      var tt = tx*tx + ty*ty + tz*tz;
      if (g === 0){
        // a primeira: o eixo do mundo menos alinhado com a tangente
        var ax = Math.abs(tx), ay = Math.abs(ty), az = Math.abs(tz);
        nx = ax <= ay && ax <= az ? 1 : 0; ny = !nx && ay <= az ? 1 : 0; nz = nx || ny ? 0 : 1;
      }
      var nt = (nx*tx + ny*ty + nz*tz)/tt;
      nx -= tx*nt; ny -= ty*nt; nz -= tz*nt;
      var nm = Math.sqrt(nx*nx + ny*ny + nz*nz);
      nx /= nm; ny /= nm; nz /= nm;
      for (var k = 0; k < LOOP_LADOS; k++){
        var o = base + (g*LOOP_LADOS + k)*3;
        loopPositions[o] = loopPtsBuf[p3]; loopPositions[o+1] = loopPtsBuf[p3+1]; loopPositions[o+2] = loopPtsBuf[p3+2];
        loopTanAttr[o] = tx; loopTanAttr[o+1] = ty; loopTanAttr[o+2] = tz;
        loopNorAttr[o] = nx; loopNorAttr[o+1] = ny; loopNorAttr[o+2] = nz;
      }
    }
    loopGeo.attributes.position.needsUpdate = true;
    loopGeo.attributes.aTan.needsUpdate = true;
    loopGeo.attributes.aNor.needsUpdate = true;
  }
  // semeia perto do pé LÍDER de uma região viva (sorteio ∝ |w|), num
  // leque voltado ao seguidor: as linhas traçadas viram a arcada da
  // região ativa — alturas variadas conforme o offset do pé
  var loopSeedTmp = new THREE.Vector3();
  var loopAxisTmp = new THREE.Vector3();
  var loopLatTmp = new THREE.Vector3();
  // PR5 — lê de `jp` (snapshot Float64 imutável do job: lead.xyzw + foll.xyz
  // por par, stride 7), não do pairStates VIVO. Enquanto o retraço é
  // fatiado por frame, todas as sondas do MESMO job enxergam a moldura de
  // cargas do instante da criação — a ordem/quantidade de draws e o
  // resultado casam com o retraço síncrono da base.
  function pickLoopSeed(out, jp){
    var tot = 0, i, o = -1;
    for (i = 0; i < NPAIR; i++) tot += Math.abs(jp[i*7+3]);
    if (tot < 0.05) return false;
    var r = loopRand()*tot;
    for (i = 0; i < NPAIR; i++){
      r -= Math.abs(jp[i*7+3]);
      if (r <= 0){ o = i*7; break; }
    }
    if (o < 0) o = (NPAIR-1)*7;
    if (Math.abs(jp[o+3]) < 0.25) return false;   // região quase morta não enche loop
    loopSeedTmp.set(jp[o], jp[o+1], jp[o+2]).normalize();
    loopAxisTmp.set(jp[o+4], jp[o+5], jp[o+6]).normalize();
    loopAxisTmp.addScaledVector(loopSeedTmp, -loopAxisTmp.dot(loopSeedTmp));
    if (loopAxisTmp.lengthSq() < 1e-6) return false;
    loopAxisTmp.normalize();
    loopLatTmp.crossVectors(loopSeedTmp, loopAxisTmp);
    // FASE 2: o viés do leque pela separação do par foi EXPERIMENTADO e
    // revertido — rejeição medida 79.7% vs 80% do leque fixo (a rejeição
    // é dominada pela topologia do campo multi-carga, não pelo offset).
    // Registrado em docs/fase-2; o débito "semeador perdulário" segue
    // aberto e segue inofensivo (0.01 ms/traço).
    out.copy(loopSeedTmp)
       .addScaledVector(loopAxisTmp, 0.02 + 0.16*loopRand())
       .addScaledVector(loopLatTmp, (loopRand() - 0.5)*0.16)
       .normalize();
    return true;
  }
  // ciclo de vida dos loops ambientes: mesmo padrão das regiões ativas
  // (idade/período/lifeEnvelope); no fim do ciclo o slot é re-traçado
  // no campo DO MOMENTO — loops acompanham a evolução das cargas
  var loopStatesA = [];
  (function initLoopStates(){
    for (var i = 0; i < LOOP_AMB; i++){
      // PR-8: `dir` = semente REAL do último traçado publicado no slot
      // (espaço do objeto, normalizada) — atualizada JUNTO do writeLoopSlot,
      // então sempre corresponde à geometria em cena. É o sinal que
      // sim/phenomena.js expõe para a descoberta espontânea de loops.
      loopStatesA.push({ age: 0, period: 34 + loopRand()*36, ok: false, dir: [0, 0, 1] });
    }
  })();
  var loopSeedOut = new THREE.Vector3();
  // PR5 (achado 6) — JOB AMBIENTE persistente. O retraço síncrono da base
  // (até 12 sondas + 4 RK4 num SÓ frame) vira uma máquina de estados que
  // gasta ≤1 sonda OU ≤1 RK4 por frame. A SEQUÊNCIA lógica é idêntica ao
  // laço `for (tries<12 && fine<4)` da base: pickLoopSeed (sorteio) + sonda
  // no mesmo passo; se a sonda passa, o RK4 do MESMO candidato roda no
  // PRÓXIMO passo. Snapshot de cargas/pares congelado na criação.
  //   loopJob = null | { slot, tries, fine, phase:'probe'|'trace', cx,cy,cz }
  var loopJob = null;
  ctx.loopJob = null;
  ctx.loopLastProbeFrame = 0; ctx.loopLastTraceFrame = 0;
  ctx.loopMaxProbeFrame = 0; ctx.loopMaxTraceFrame = 0; ctx.loopMaxOpsFrame = 0;
  function startAmbientJob(slot){
    snapshotChargesTo(ambSnapChg);
    snapshotPairsTo(ambSnapPair);
    loopJob = { slot: slot, tries: 0, fine: 0, phase: 'probe', cx: 0, cy: 0, cz: 0 };
    ctx.loopJob = loopJob;
  }
  function endAmbientJob(){ loopJob = null; ctx.loopJob = null; }
  // devolve 'probe' (gastou 1 sonda Euler neste passo), 'trace' (1 RK4) ou
  // '' (nada — pickLoopSeed abortou o job, equivalente ao `break` da base)
  function stepAmbientJob(){
    var job = loopJob;
    if (job.phase === 'probe'){
      if (!pickLoopSeed(loopSeedOut, ambSnapPair)){ endAmbientJob(); return ''; }
      job.cx = loopSeedOut.x; job.cy = loopSeedOut.y; job.cz = loopSeedOut.z;
      if (!probeFieldLine(loopSeedOut.x, loopSeedOut.y, loopSeedOut.z, 1.035, 1.95, ambSnapChg)){
        job.tries++;
        if (job.tries >= 12 || job.fine >= 4) endAmbientJob();
        return 'probe';                    // sonda rejeitou → próxima tentativa
      }
      job.fine++; job.phase = 'trace';
      return 'probe';                      // sonda aprovou → RK4 no próximo passo
    }
    // phase === 'trace': RK4 fino do candidato JÁ guardado (sem draw novo)
    var nP = traceFieldLine(job.cx, job.cy, job.cz, 1.035, 1.95, 0.02, ambSnapChg);
    if (nP > 0){
      writeLoopSlot(job.slot, nP);
      var st = loopStatesA[job.slot];
      st.ok = true; st.age = 0; st.period = 34 + loopRand()*36;
      // PR-8: a âncora educativa segue a MESMA publicação da geometria — um
      // retraço que falha preserva dir antiga junto com o arco antigo em cena.
      st.dir[0] = job.cx; st.dir[1] = job.cy; st.dir[2] = job.cz;
      endAmbientJob();
      return 'trace';
    }
    job.tries++;
    if (job.tries >= 12 || job.fine >= 4) endAmbientJob();
    else job.phase = 'probe';
    return 'trace';
  }
  // ARCADA PÓS-FLARE: slots extras re-semeados a cada flare ao longo da
  // tangente da PIL; acendem em SEQUÊNCIA (o "zíper" da reconexão
  // propagando pela linha neutra), com o envelope GRADUAL do flare, e
  // esfriam de branco-quente para a paleta coronal
  var arcStates = [];
  (function initArcStates(){
    for (var i = 0; i < LOOP_ARC; i++) arcStates.push({ ok: false, delay: 0, off: 0, largo: 1 });
  })();
  ctx.lastArcAbsMax = 0;   // FASE 4: pico corrente da arcada escura (QA)
  ctx.arcQueueN = 0;
  var arcAtt = 0;          // PR5: tentativa corrente da arcada em voo (0..2)
  var arcLive = false;
  var arcSeedBase = new THREE.Vector3();
  var arcSeedTan = new THREE.Vector3();
  var arcSeedPerp = new THREE.Vector3();
  var arcSeedOut = new THREE.Vector3();
  function clearArcades(){
    ctx.arcQueueN = 0; arcAtt = 0; arcLive = false;
    for (var i=0;i<LOOP_ARC;i++){
      arcStates[i].ok=false;
      loopEnvArr[LOOP_AMB+i]=0; loopCoolArr[LOOP_AMB+i]=0; loopHotArr[LOOP_AMB+i]=0;
    }
    ctx.lastArcAbsMax=0;
  }
  function scheduleFlareArcade(){
    // `loops` é o master de TODAS as estruturas: com zero não agenda nem
    // deixa rescaldo oculto pronto para reaparecer mais tarde.
    if (!ctx.subToggle || !ctx.subToggle.loops || ctx.LOOP_K <= 0.001){ clearArcades(); return false; }
    // congela a moldura da PIL do EVENTO (o Sol gira; a arcada não
    // pode escorregar para outra moldura no meio do rescaldo)
    arcSeedBase.copy(ctx.surfFlareDir);
    arcSeedTan.copy(ctx.flareTanDir);
    arcSeedPerp.copy(ctx.flarePerpDir);
    // PR5 (achado 6) — snapshot das cargas do EVENTO: as arcadas fatiadas
    // por frame enxergam a moldura de campo do disparo. Um novo flare
    // reinicia o lote (arcQueueN/arcAtt), CANCELANDO só as arcadas em voo;
    // o job AMBIENTE (loopJob) fica intocado — pausa e retoma, não reinicia.
    snapshotChargesTo(arcSnapChg);
    loopUniforms.uPil.value.copy(arcSeedTan);
    for (var i = 0; i < LOOP_ARC; i++){
      var st = arcStates[i];
      st.ok = false;
      // o vão entre um arco e o outro e a largura de cada um mudam de arco
      // para arco e de clarão para clarão (da semente dele, sem gastar sorteio)
      var acaso = Math.sin((i + 1)*12.9898 + ctx.flareSeedVal*0.7)*43758.5453; acaso -= Math.floor(acaso);
      st.largo = 0.7 + 0.9*((acaso*7.13) % 1);
      st.off = ((LOOP_ARC > 1 ? i/(LOOP_ARC-1) : 0.5) - 0.5) * 0.16 + (acaso - 0.5)*0.022 + (loopRand() - 0.5)*0.015;
      st.delay = i*0.10 + loopRand()*0.05;
      loopEnvArr[LOOP_AMB + i] = 0;
      loopCoolArr[LOOP_AMB + i] = 0;
    }
    ctx.arcQueueN = LOOP_ARC;
    arcAtt = 0; arcLive = true;
    return true;
  }
  // uma linha só é ARCADA se pousar PERTO do flare (≤ ~23°): a PIL de
  // sol calmo pode conectar o ponto a outra região/polo — laço gigante
  // que leria como raio saindo do disco, não como arcada pós-flare
  function arcTraceCompact(nP){
    if (nP === 0) return false;
    var e0 = (nP - 1)*3;
    var ex = loopTraceBuf[e0], ey = loopTraceBuf[e0+1], ez = loopTraceBuf[e0+2];
    var em = Math.sqrt(ex*ex + ey*ey + ez*ez) + 1e-9;
    return (ex*arcSeedBase.x + ey*arcSeedBase.y + ez*arcSeedBase.z)/em > 0.92;
  }
  // PR5 (achado 6) — UMA tentativa (1 RK4) da arcada corrente por chamada;
  // o updateLoops chama no máx 1×/frame (era até 2 jobs × 3 RK4 = 6 RK4/
  // frame — parte do pico do achado 6 no rescaldo do flare). i = slot
  // corrente do lote (LOOP_ARC - arcQueueN); arcAtt = tentativa (0..2). A
  // moldura de campo vem do snapshot arcSnapChg do disparo.
  //   parte do lado de UMA polaridade (offset ATRAVÉS da PIL ~ onde a
  //   fita estaciona na fase gradual): a linha sobe, cruza a linha neutra
  //   e pousa do outro lado. across 0.06–0.12 dá ápice 1.03–1.17 com pouso
  //   ≤ ~10° — a arcada baixa clássica. Se o campo local não fechar
  //   compacto em 3 tentativas, o slot fica apagado (resultado físico).
  function stepArcadeJob(){
    var i = LOOP_ARC - ctx.arcQueueN;
    var st = arcStates[i];
    var att = arcAtt;
    var across = -0.06*st.largo - 0.03*att;
    arcSeedOut.copy(arcSeedBase)
      .addScaledVector(arcSeedTan, st.off + (att > 0 ? (loopRand() - 0.5)*0.02 : 0))
      .addScaledVector(arcSeedPerp, across)
      .normalize();
    var nP = traceFieldLine(arcSeedOut.x, arcSeedOut.y, arcSeedOut.z, 1.025, 1.35, 0.01, arcSnapChg);
    if (arcTraceCompact(nP)){
      writeLoopSlot(LOOP_AMB + i, nP);
      st.ok = true;
      ctx.arcQueueN--; arcAtt = 0;                     // arcada resolvida → próxima
    } else {
      arcAtt++;
      if (arcAtt >= 3){ ctx.arcQueueN--; arcAtt = 0; } // esgotou 3 tentativas → próxima
    }
  }
  // atualização por frame (chamada no animate): laços de índice, sem
  // closures — zero alocações. PR5 (achado 6) — ORÇAMENTO por frame:
  // ≤1 sonda Euler OU ≤1 RK4 fino, NUNCA ambos, nunca múltiplos RK4.
  // Prioridade: ARCADA de flare (RK4) sobre o retraço ambiente. Enquanto
  // uma arcada corre, o job ambiente PAUSA (loopJob preservado) e retoma
  // depois — não reinicia.
  function updateLoops(delta){
    var loopsOn = ctx.subToggle.loops && ctx.LOOP_K > 0.001;
    var act = coronaRaysUniforms.uActivity.value;
    var i, st;
    var didProbe = 0, didTrace = 0;
    if (!loopsOn && (ctx.arcQueueN > 0 || arcLive)) clearArcades();
    if (loopsOn && ctx.arcQueueN > 0){
      stepArcadeJob();                    // 1 RK4 (arcada tem prioridade)
      didTrace = 1;
    } else if (loopsOn){
      // job ambiente persistente: cria no PRIMEIRO slot vencido/vazio,
      // senão avança o job em voo por 1 passo (sonda OU RK4)
      if (!loopJob){
        for (i = 0; i < LOOP_AMB; i++){
          st = loopStatesA[i];
          if (!st.ok || st.age >= st.period*0.90){ startAmbientJob(i); break; }
        }
      }
      if (loopJob){
        var op = stepAmbientJob();
        if (op === 'probe') didProbe = 1;
        else if (op === 'trace') didTrace = 1;
      }
    }
    // QA (achado 6): contadores de orçamento por frame. lastProbe/lastTrace
    // = trabalho DESTA chamada; maxProbe/maxTrace/maxOps = pico observado
    // (gate: cada ≤1; ops = probe+trace ≤1, nunca ambos num mesmo frame).
    ctx.loopLastProbeFrame = didProbe;
    ctx.loopLastTraceFrame = didTrace;
    if (didProbe > ctx.loopMaxProbeFrame) ctx.loopMaxProbeFrame = didProbe;
    if (didTrace > ctx.loopMaxTraceFrame) ctx.loopMaxTraceFrame = didTrace;
    if (didProbe + didTrace > ctx.loopMaxOpsFrame) ctx.loopMaxOpsFrame = didProbe + didTrace;
    var arcMax = 0, arcAbsMax = 0;
    for (i = 0; i < LOOP_ARC; i++){
      st = arcStates[i];
      var envA = 0, envAbs = 0;
      if (st.ok){
        var ta = ctx.surfFlareT - st.delay;
        if (ta > 0){
          // FASE 2: a arcada NÃO aparece durante o flash impulsivo —
          // fisicamente os laços pós-reconexão crescem na fase gradual,
          // e visualmente a arcada de frente lia como "anéis fantasma"
          // ao redor do core (flagrado unânime pelo painel de juízes,
          // presente até no controle sem knobs). Gate 0.55→1.05 no
          // relógio do evento; em t>=2.5 (check B4) já vale 1.
          var arcGate = Math.min(1, Math.max(0, (ctx.surfFlareT - 0.55)/0.5));
          envA = ctx.flareEnvGrad(ta) * 1.25 * ctx.surfFlareAmp * arcGate * ctx.LOOP_K;
          var hotK = Math.exp(-ta*0.30);
          loopHotArr[LOOP_AMB + i] = hotK;
          // o laço que ESFRIA troca emissão por ABSORÇÃO (em H-alfa a arcada
          // fria aparece ESCURA sobre o disco): o escuro entra enquanto o
          // branco sai, segura e drena devagar
          var frio = Math.min(1, Math.max(0, (ta - 1.5)/5.5));
          envAbs = frio*frio*(3 - 2*frio) * Math.exp(-Math.max(0, ta - 7)*0.16) *
                   Math.min(1, ctx.surfFlareAmp) * arcGate * Math.min(1, ctx.LOOP_K/0.55);
          // um clarão novo refaz a arcada: a velha sai antes dele, sem sumir de um quadro ao outro
          var saida = Math.min(1, Math.max(0, ctx.surfFlareCooldown/1.5));
          envA *= saida; envAbs *= saida;
        }
      }
      if (envA < 0.004) envA = 0;
      if (envAbs < 0.004) envAbs = 0;
      loopEnvArr[LOOP_AMB + i] = envA;
      loopCoolArr[LOOP_AMB + i] = Math.min(1, envAbs);
      if (envA > arcMax) arcMax = envA;
      if (envAbs > arcAbsMax) arcAbsMax = envAbs;
    }
    for (i = 0; i < LOOP_AMB; i++){
      st = loopStatesA[i];
      if (!loopsOn || !st.ok){ loopEnvArr[i] = 0; continue; }
      st.age += delta;
      // brilho = ciclo de vida × knob × atividade global do ciclo
      // ("uma estrela, um estado": sol ativo tem coroa mais cheia)
      loopEnvArr[i] = lifeEnvelope(st.age/st.period) * ctx.LOOP_K * (0.65 + 0.55*act);
      loopHotArr[i] = 0;
    }
    loopUniforms.uTime.value = ctx.elapsed;
    loopUniforms.uRes.value.set(renderer.domElement.width, renderer.domElement.height);
    loopMesh.visible = loopsOn;
    // arcada escura: só entra no draw quando algum slot esfriou de fato
    loopAbsUniforms.uTime.value = ctx.elapsed;
    ctx.lastArcAbsMax = arcAbsMax;
    loopAbsMesh.visible = loopsOn && arcAbsMax > 0;
  }
  ctx.loopGroup = loopGroup; ctx.loopMesh = loopMesh; ctx.loopAbsMesh = loopAbsMesh;
  ctx.loopUniforms = loopUniforms; ctx.loopStatesA = loopStatesA;
  ctx.arcStates = arcStates; ctx.loopStats = loopStats;
  ctx.loopEnvArr = loopEnvArr; ctx.LOOP_AMB = LOOP_AMB; ctx.LOOP_ARC = LOOP_ARC;
  ctx.updateLoops = updateLoops; ctx.scheduleFlareArcade = scheduleFlareArcade;
  ctx.clearArcades = clearArcades;
}
