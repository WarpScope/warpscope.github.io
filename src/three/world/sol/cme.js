// atmosphere/cme.js — a ejeção: relógio, cinemática fechada, a forma que a
// corda (`cordas.js`) e a casca dividem, e a casca marchada analítica. Estado
// mutável (ctx.cme*) compartilhado; refs de flares/perf são adiadas via ctx.*
// (criadas em estágios posteriores do init, lidas só em runtime).

import * as THREE from 'three';

export function createCME(ctx){
  var scene = ctx.scene,
      TP = ctx.TP, NOISE_GLSL = ctx.NOISE_GLSL, SUN_RADIUS = ctx.SUN_RADIUS,
      cmeRand = ctx.cmeRand, sunMesh = ctx.sunMesh;
  // ---------------------------------------------------------------
  // FASE 5 — "Erupção": CME de flux-rope que se desprende em flares
  // GRANDES. A casca é raymarched ANALÍTICA (sem textura 3D): um tubo em
  // volta do mesmo esqueleto da corda, que engorda enquanto sobe. A frente
  // clara é a parede do tubo; o vão escuro é o interior; o núcleo é a própria
  // proeminência, que é malha (`cordas.js`), não volume. O brilho leva o peso
  // de THOMSON sin²(ângulo ao plano do céu): ejeção no limbo é brilhante, a
  // que vem de frente ("halo") é tênue — física, não estética.
  // Cinemática em FORMA FECHADA (rise lento → aceleração sincronizada
  // com a fase impulsiva do flare → cruzeiro auto-similar): saltar o
  // relógio via hook reproduz qualquer instante, determinístico.
  // Knob cme default 0 = nenhum evento dispara, mesh invisível, frame
  // e custo idênticos ao baseline.
  // ---------------------------------------------------------------
  var CME_STEPS = TP.cmestep | 0;
  var CME_ROUT = 5.0;               // até onde a frente chega antes de sumir
  ctx.cmeT = 999, ctx.cmeAmp = 0, ctx.cmeCooldown = 0, ctx.cmeCount = 0;
  ctx.cmeKilled = false;            // kill-switch do auto-tune (padrão cvolKilled)
  var cmeDir = new THREE.Vector3(0, 0, 1);
  var cmeAxis = new THREE.Vector3(1, 0, 0);
  var cmeSeedVal = 0;
  ctx.lastCmeHDR = 0;
  var cmeWorldTmp = new THREE.Vector3();
  // transplante: scratch da rotação pura (ver uso no updateCME)
  var cmeRotM4 = new THREE.Matrix4();
  // cinemática fechada: v(t) = 0.045 + 0.19·smoothstep((t-1.2)/2.6);
  // D(t) = ∫v dt tem primitiva analítica (x³ − x⁴/2 no trecho suave) —
  // rise lento do rope (~1.2s, o rope infla no lugar), aceleração
  // impulsiva SINCRONIZADA com a fase impulsiva do flare, cruzeiro
  // constante. Evento visível ~7-8s — o mesmo fôlego do rescaldo
  // gradual do flare (τ≈6s), tempo comprimido de VFX como tudo aqui.
  function cmeSmoothInt(x){
    if (x <= 0) return 0;
    if (x >= 1) return x - 0.5;
    var x3 = x*x*x;
    return x3 - 0.5*x3*x;
  }
  function cmeDist(t){
    return 0.045*t + 0.19*2.6*cmeSmoothInt((t - 1.2)/2.6);
  }
  // geometria auto-similar do instante t (escreve em cmeGeomOut — sem
  // alocação; usada pelo update, pelos hooks e pelo QA). Meio-ângulo
  // de expansão ~26° (rho cresce 0.45/R percorrido — CMEs típicas têm
  // 25-35°); brilho superficial dilui com a expansão (conservação de
  // massa na casca) e a frente esmaece ao alcançar a borda do domínio.
  var cmeGeomOut = { d:0, cx:0, rho:0, front:0, env:0, fo:1 };
  function cmeGeomAt(t){
    var d = cmeDist(t);
    var rho = 0.16 + 0.45*d;
    var cx = 1.09 + d;
    var rise = t/0.7; rise = rise < 0 ? 0 : (rise > 1 ? 1 : rise);
    rise = rise*rise*(3.0 - 2.0*rise);
    var dil = Math.pow(0.16/rho, 1.1);
    var front = cx + rho;
    var fo = 1.0 - THREE.MathUtils.smoothstep(front, 0.48*CME_ROUT, CME_ROUT);
    cmeGeomOut.d = d; cmeGeomOut.cx = cx; cmeGeomOut.rho = rho;
    cmeGeomOut.front = front; cmeGeomOut.fo = fo;
    cmeGeomOut.env = rise * dil * fo;
    return cmeGeomOut;
  }
  // A FORMA, a mesma na corda (`cordas.js`) e na casca: a "casquinha de
  // sorvete" das ejeções (Thernisien 2011), duas pernas radiais a ±α e o arco
  // tangente às duas, com o ápice em H. O α sai de exigir que, no ápice do
  // filamento quieto, esse arco corte a superfície nos dois pés (±PE): baixo
  // ele é um arco deitado de 2·PE; alto, o bulbo de ~26° de meio-ângulo.
  function apiceDaCorda(t){ var g = cmeGeomAt(t); return g.cx - 0.34*g.rho; }
  var PE = 0.17, H0 = apiceDaCorda(0);
  var SEN = (H0*H0 + 1 - 2*H0*Math.cos(PE))/(H0*H0 - 1), COS = Math.sqrt(1 - SEN*SEN);
  // raio do tubo da casca, por distância ao centro: nasce justo na corda e
  // engorda enquanto a frente sobe, até a proporção medida nas ejeções maduras
  function capaDaCasca(front){ return 0.34*(1 - Math.exp(-(front - 1)/0.55)); }
  // o topo gira ao subir (os pés não): anti-horário no norte, horário no sul,
  // a regra das torções de cada hemisfério
  function giroDoTopo(dir, t){
    return (dir.y < 0 ? -1.2 : 1.2)*THREE.MathUtils.smoothstep(apiceDaCorda(t) - H0, 0, 1.1);
  }
  function launchCME(amp){
    ctx.cmeT = 0;
    ctx.cmeAmp = amp;
    cmeDir.copy(ctx.surfFlareDir);
    cmeAxis.copy(ctx.flareTanDir);
    cmeSeedVal = cmeRand()*100.0;
    ctx.cmeCooldown = 20;
    ctx.cmeCount++;
    // Emissor canônico: prévia, evento natural, diretor e QA passam por
    // esta mesma origem. A camada educativa decide quando a frente já
    // emergiu visualmente do disco; aqui só publicamos a física real.
    ctx.eduEvent('cme',cmeDir.x,cmeDir.y,cmeDir.z,amp);
  }
  // gatilho: chamado quando um flare dispara (natural ou forçado). Só
  // flare GRANDE solta CME — a probabilidade cresce com a amplitude
  // (X-class ~certo, M-class raro), no stream próprio cmeRand.
  function maybeLaunchCME(){
    if (ctx.CME_K <= 0.001 || CME_STEPS <= 0 || ctx.cmeKilled || ctx.semEjecoes) return false;
    if (ctx.cmeT < 900 || ctx.cmeCooldown > 0) return false;
    var p = (ctx.surfFlareAmp - 0.85)/0.45;
    p = Math.max(0, Math.min(1, p)) * Math.min(1, ctx.CME_K);
    if (p <= 0 || cmeRand() >= p) return false;
    launchCME(ctx.surfFlareAmp);
    return true;
  }
  var cmeMesh = null, cmeUniforms = null;
  var cmeInvRot = new THREE.Matrix3();
  if (CME_STEPS > 0){
    cmeUniforms = {
      uInvRotC: { value: cmeInvRot },
      uCmeDir: { value: cmeDir },
      uCmeAxis: { value: cmeAxis },
      // x = ápice do esqueleto, y = espessura da casca (por raio), w =
      // amplitude (envelope × knob)
      uCmeKin: { value: new THREE.Vector4(1, 0.05, 0, 0) },
      // x = giro do topo, y = raio do tubo (por raio), z = semente do evento
      uCmeMat: { value: new THREE.Vector4(0, 0, 0, 0) }
    };
    var cmeMatShader = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: cmeUniforms,
      vertexShader: [
        'varying vec3 vWorld;',
        'void main(){',
        '  vec4 w = modelMatrix * vec4(position, 1.0);',
        '  vWorld = w.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * w;',
        '}'
      ].join('\n'),
      fragmentShader: NOISE_GLSL + '\n' + [
        '#define CME_STEPS ' + CME_STEPS,
        '#define SEN ' + SEN.toFixed(6),
        '#define COS ' + COS.toFixed(6),
        '#define ARCO ' + (Math.PI/2 + Math.asin(SEN)).toFixed(6),

        // transplante: raymarch em espaço de MUNDO — ver coronaVolume.js
        // F1 (Sol real): mesma ponte do cvol — `.toFixed(6)` zera o raio
        // físico, e aqui o estrago é pior: o `1.0/SUN_R` da linha da
        // marcha vira INFINITO e a ejeção some sem erro nenhum.
        '#define SUN_R ' +
          (ctx.SUN_R_GLSL || (ctx.SUN_RADIUS_WORLD || SUN_RADIUS).toFixed(6)),
        'uniform mat3 uInvRotC;',
        'uniform vec3 uCmeDir;',
        'uniform vec3 uCmeAxis;',
        'uniform vec4 uCmeKin;',
        'uniform vec4 uCmeMat;',
        'varying vec3 vWorld;',
        'out vec4 fragColor;',
        'void main(){',
        '  vec3 ro = cameraPosition;',
        '  vec3 rd = normalize(vWorld - cameraPosition);',
        '  float b = dot(ro, rd);',
        '  float R = SUN_R * ' + CME_ROUT.toFixed(3) + ';',
        '  float disc = b*b - (dot(ro,ro) - R*R);',
        '  if (disc <= 0.0){ fragColor = vec4(0.0); return; }',
        '  float sq = sqrt(disc);',
        '  float t0 = max(-b - sq, 0.0);',
        '  float t1 = -b + sq;',
        // o raio que atinge o DISCO não contribui (mesmo corte do cvol:
        // a coroa à frente do disco é invisível e os transparentes
        // desenham depois dos opacos — sem isto somaria sobre o disco)
        '  float di = b*b - (dot(ro,ro) - SUN_R*SUN_R);',
        '  if (di > 0.0){ fragColor = vec4(0.0); return; }',
        // F1 (Sol real): guarda proporcional ao raio — ver coronaVolume.js
        '  if (t1 <= t0 + ' +
          (ctx.SEG_EPS_GLSL || '1e-4') +
          '){ fragColor = vec4(0.0); return; }',
        // marcha no espaço do OBJETO (uma transformação, marcha linear)
        '  float invR = 1.0/SUN_R;',
        '  vec3 roO = (uInvRotC * ro) * invR;',
        '  vec3 rdO = normalize(uInvRotC * rd);',
        // só o trecho do raio que cruza a esfera que envolve o bulbo: o ápice
        // do esqueleto mais o raio do tubo por cima, o miolo por baixo
        '  float H = uCmeKin.x;',
        '  vec3 oc = roO - uCmeDir*(H*0.78);',
        '  float bB = dot(oc, rdO);',
        '  float rBub = H*0.66 + 0.06;',
        '  float dB = bB*bB - (dot(oc,oc) - rBub*rBub);',
        '  if (dB <= 0.0){ fragColor = vec4(0.0); return; }',
        '  float sqB = sqrt(dB);',
        '  float tO = max(-bB - sqB, max(t0*invR, 0.0));',
        '  float tB = min(-bB + sqB, t1*invR);',
        '  if (tB <= tO + 1e-5){ fragColor = vec4(0.0); return; }',
        '  float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453);',
        '  float alto = max(H - 1.0, 0.05);',
        '  vec3 b0 = cross(uCmeDir, uCmeAxis);',
        '  float bC = H/(1.0 + SEN), rC = bC*SEN;',
        '  float sum = 0.0; float hsum = 0.0;',
        '  float passo = 0.0;',
        '  for (int i = 0; i < CME_STEPS; i++){',
        '    if (tO > tB) break;',
        '    vec3 p = roO + rdO*tO;',
        '    float r = length(p);',
        // a mesma moldura da corda (`cordas.js`): o topo gira, os pés não, e
        // perto da superfície tudo se afunila para eles
        '    float sobe = smoothstep(0.0, 1.0, (r - 1.0)/alto);',
        '    float g = uCmeMat.x*sobe;',
        '    vec3 ax = cos(g)*uCmeAxis + sin(g)*b0;',
        '    float z = dot(p, uCmeDir), x = dot(p, ax), y = dot(p, cross(uCmeDir, ax));',
        '    float funil = mix(0.45, 1.0, sqrt(clamp((r - 1.0)/alto, 0.0, 1.0)));',
        '    float w = min(atan(abs(x), z)/funil, 3.1);',
        '    float rx = sqrt(x*x + z*z);',
        '    vec2 q = rx*vec2(cos(w), sin(w));',
        '    y /= funil;',
        // distância com sinal ao esqueleto (o arco e as duas pernas) no plano
        // dele, e o caminho s andado ao longo dele
        '    vec2 qc = q - vec2(bC, 0.0);',
        '    float fi = atan(qc.y, qc.x);',
        '    float dx, s;',
        '    if (fi < ARCO){ dx = length(qc) - rC; s = fi*rC; }',
        '    else { dx = q.y*COS - q.x*SEN; s = ARCO*rC + bC*COS - (q.x*COS + q.y*SEN); }',
        '    float D = length(vec2(dx, y));',
        '    float tubo = uCmeMat.y*r;',
        '    float e = (D - tubo)/(uCmeKin.y*r);',
        // passo curto junto da casca, largo longe dela: a borda sai nítida
        // com o mesmo número de amostras
        '    passo = max(abs(D - tubo)*funil*0.75, uCmeKin.y*r*0.45)*(i == 0 ? jit : 1.0);',
        '    tO += passo;',
        '    if (r < 1.01) continue;',
        // a frente é uma casca: a borda de fora corta seco, a de dentro
        // desbota para o vão (a cavidade), que não fica vazio de todo
        '    float casca = e > 0.0 ? exp(-e*e*3.0) : 0.95*exp(-e*e*0.55) + 0.05*exp(e*0.35);',
        '    if (casca < 0.004) continue;',
        // os fios do campo correm enrolados no tubo
        '    float volta = 1.9*atan(0.55*s/max(rC, 0.1));',
        '    float c = atan(y, dx) + (x < 0.0 ? -volta : volta);',
        '    float n = fbmLight(vec3(cos(c)*3.4, sin(c)*3.4, volta*0.8 + uCmeMat.z));',
        // nas pernas as duas paredes se cruzam na visada: ali os fios amansam
        '    float fil = max(mix(0.95, 0.55 + 1.5*n, exp(-1.6*max(s/max(rC, 0.1) - ARCO + 0.5, 0.0))), 0.06);',
        // Thomson: sin² do ângulo entre a visada e o raio (o plano do céu
        // brilha, o que vem de frente é tênue)
        '    float mu = dot(p, rdO)/r;',
        '    float d = casca*fil*(0.22 + 0.78*(1.0 - mu*mu))*mix(0.35, 1.0, sobe)*smoothstep(1.01, 1.08, r);',
        '    sum += d*passo;',
        '    hsum += d*passo*clamp((r - 1.0)*0.8, 0.0, 1.0);',
        '  }',
        '  if (sum <= 1e-5){ fragColor = vec4(0.0); return; }',
        // luz branca da fotosfera espalhada pelos elétrons, quente como a coroa
        '  vec3 col = mix(vec3(1.0, 0.88, 0.70), vec3(1.0, 0.70, 0.46), clamp(hsum/sum*0.7, 0.0, 1.0));',
        '  fragColor = vec4(col*(sum*1.25*uCmeKin.w), 1.0);',
        '}'
      ].join('\n'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      side: THREE.BackSide
    });
    // o suporte da marcha é uma ESFERA que envolve o domínio, vista por
    // dentro: o plano de 7 R de antes era menor que a bolha a menos de ~10 R
    // e a cortava em linha reta. Cada pixel vê UMA face de trás, com a câmera
    // fora ou dentro do domínio (2 % de folga: a malha inscrita encolhe 0,9 %)
    cmeMesh = new THREE.Mesh(new THREE.SphereGeometry(SUN_RADIUS*CME_ROUT*1.02, 48, 24), cmeMatShader);
    cmeMesh.renderOrder = -0.75;   // depois da coroa (-1), antes da arcada escura (-0.5)
    cmeMesh.visible = false;
    scene.add(cmeMesh);
  }

  // update por frame do CME (relógio, uniforms, visibilidade, lente).
  // Com knob 0 ou sem evento: só comparações — custo ~zero, sem estado.
  function updateCME(delta){
    if (ctx.cmeCooldown > 0) ctx.cmeCooldown -= delta;
    if (ctx.semEjecoes && ctx.cmeT < 900) ctx.cmeT = 999;   // o filme que dispensa a ejeção recolhe a que estiver em voo
    var active = ctx.cmeT < 900;
    if (active){
      ctx.cmeT += delta;
      cmeGeomAt(ctx.cmeT);
      if (cmeGeomOut.front > CME_ROUT || ctx.cmeT > 18){ ctx.cmeT = 999; active = false; }
    }
    var on = active && ctx.CME_K > 0.001 && CME_STEPS > 0 && !ctx.cmeKilled && ctx.subToggle.cme;
    ctx.lastCmeHDR = 0;
    if (cmeMesh) cmeMesh.visible = on;
    if (!on) return;
    var g = cmeGeomOut;
    // peso de Thomson GLOBAL para a lente/QA: sin² do ângulo do evento
    // ao plano do céu (o shader refina por amostra)
    cmeWorldTmp.copy(cmeDir).applyQuaternion(sunMesh.quaternion);
    var muC = cmeWorldTmp.dot(ctx.camDirN);
    var thom = 1.0 - muC*muC;
    ctx.lastCmeHDR = g.env * ctx.cmeAmp * (0.25 + 0.75*thom) * Math.min(1.5, ctx.CME_K);
    // transplante: matrixWorld herdaria a ESCALA do group receptor;
    // a inversa tem de ser rotação pura (eixo + giro) — da quaternion
    cmeInvRot.setFromMatrix4(cmeRotM4.makeRotationFromQuaternion(sunMesh.quaternion)).transpose();
    var capa = capaDaCasca(g.front);
    cmeUniforms.uCmeKin.value.set(g.front/(1 + capa), 0.036, 0,
      g.env * ctx.cmeAmp * Math.min(1.5, ctx.CME_K));
    cmeUniforms.uCmeMat.value.set(giroDoTopo(cmeDir, ctx.cmeT), capa, cmeSeedVal, 0);
  }
  ctx.cmeMesh = cmeMesh; ctx.cmeUniforms = cmeUniforms; ctx.cmeInvRot = cmeInvRot;
  ctx.formaDaCorda = { PE: PE, SEN: SEN, COS: COS };
  ctx.apiceDaCorda = apiceDaCorda; ctx.giroDoTopo = giroDoTopo;
  ctx.cmeDir = cmeDir; ctx.cmeAxis = cmeAxis; ctx.cmeGeomAt = cmeGeomAt;
  ctx.launchCME = launchCME; ctx.maybeLaunchCME = maybeLaunchCME;
  ctx.updateCME = updateCME; ctx.CME_STEPS = CME_STEPS;
}
