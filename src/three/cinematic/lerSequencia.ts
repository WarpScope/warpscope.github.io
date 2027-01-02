// Item 75: sequência JSON → planos usados pelo relógio único de Journey.
import type { Vector3 } from 'three';
import { MODOS_DA_LENTE, type ModoDaLente } from '../core/engine';
import { lerAmostra, lerMarcas, type AmostraDoPlano, type MarcaDoPlano } from './amostra';
import { booleano, erro, lista, numero, objeto, opcional, texto } from './dadosDoRoteiro';
import { lerApoiosDoPlano, type ApoiosDoPlano } from './apoiosDoRoteiro';
import { lerPlanoDeCamera, type CameraDoPlano } from './lerPlanoDeCamera';

interface ShotCaption {
  /** fração do shot em que a legenda ENTRA */
  at: number;
  text: string;
  sub?: string;
  /**
   * O PAR EM INGLÊS (item 130/F3). O português continua sendo a CHAVE —
   * é por ele que `REVEAL_T` acha o beat do estilingue, que a auditoria
   * do roteiro nomeia a legenda e que os juízes a procuram —, e o inglês
   * chega ao lado. Legenda sem `en` fica em português na tela inglesa:
   * piso declarado, e não buraco silencioso.
   */
  en?: { text: string; sub?: string };
  /** janela de exibição em segundos de VIAGEM (padrão 8,6) */
  dur?: number;
  /** autoriza esta legenda, e somente ela, a sobreviver ao corte do plano */
  bridge?: boolean;
}

export interface Shot extends CameraDoPlano, ApoiosDoPlano {
  /** nome do plano, único no filme que o declara (o solar o dá a todos):
   *  é por ele que os testes e as ferramentas o acham, em vez do índice */
  nome?: string;
  /** A inclinação do plano conta a partir do polo da galáxia, e não do polo do
   *  filme: preserva a orientação da Via Láctea no documentário, e é a saída de
   *  quem olha para perto do polo do filme, onde a inclinação dá saltos. No
   *  JSON: `"polo": "galaxia"`. */
  poloGalactico?: boolean;
  captions?: ShotCaption[];
  /** assuntos declarados para a direção de etiquetas existente.
   *  'SOL' e 'SGR' são pseudo-alvos; um id de `CORPOS_DO_SISTEMA` ou de
   *  `LUAS_DO_SISTEMA` ('earth', 'moon', 'io'…) nomeia o corpo da casa; um
   *  lugar do céu, uma companheira ou um exoplaneta, pelo nome da Busca
   *  (`assuntos.ts`); o resto é nome de estrela do HYG. Quem passa
   *  `assuntoConhecido` ao leitor recusa na montagem o nome que não
   *  resolve; sem ele, o que não resolve some calado no desenho. */
  target?: string[];
  /** silencia as etiquetas de fundo durante o beat */
  quiet?: boolean;
  /** linha de destino com distância viva: 'SGR' ou nome de estrela */
  dest?: string;
  /**
   * A LÍNGUA DO OLHAR (lei do dono, 19/08): 'frente' é o padrão e não
   * se escreve — a câmera olha para onde vai. 'assunto' declara órbita
   * ou contemplação de um alvo (trava, rasante, revelação da galáxia).
   * 'tras' declara acento traseiro CURTO (a dobradiça de CASA, a fuga
   * do buraco negro). A lei executável (roteiroPerfil.test) cobra a
   * frente de quem não declarou e o limite de duração de quem declarou.
   */
  lingua?: 'frente' | 'assunto' | 'tras';
  /**
   * A LENTE DE CINEMA DA CENA (decisão do dono, 09/10: "o diretor
   * escolhe, cena por cena; o Atlas segue limpo"). Durante o filme é ela
   * que vale, e não a escolha do visitante em Ajustes; ausente, a cena
   * vai sem lente ('nenhuma'). Não confundir com `lente` da câmera, que
   * é o campo de visão (`lerPlanoDeCamera`). Quem aplica é o Director
   * (`director/lenteDoFilme.ts`).
   */
  lenteDeCinema?: ModoDaLente;
  /**
   * A FORÇA DOS FANTASMAS DA LENTE neste plano (dono, 20/12: "no máximo pode
   * mexer na força dos efeitos"): multiplica só os fantasmas e o anel da
   * lente da cena (hexágonos, orbes, halo arco-íris); o brilho, os raios e o
   * risco ficam inteiros. De 0 a 1; ausente = 1.
   */
  fantasmasDaLente?: number;
  /**
   * O RELÓGIO QUE ANDA (E0 do filme estelar): durante este plano a data do
   * céu avança tantos dias por segundo de filme — os planetas de TRAPPIST-1
   * giram na tela. Ausente, o céu fica parado no plano. Quem faz a data é o
   * filme (`filmes/montagem.ts`, `relogioDosPlanos`); o leitor só a lê. No
   * JSON: `"relogio": {"diasPorSegundo": 1.5}` ou um número nomeado.
   */
  diasPorSegundo?: number;
  /**
   * O CORPO QUE A CÂMERA ACOMPANHA (19/12/2026, o Júpiter de "O que a luz
   * toca"): a câmera do plano é escrita em relação ao PINO do corpo, e com a
   * data correndo o corpo anda na órbita; o motor soma à câmera o quanto o
   * corpo saiu do pino neste quadro, como um observador que viaja com ele.
   * Só gigantes (quem monta o filme recusa o resto). No JSON, no bloco
   * `camera`: `"acompanha": "jupiter"`.
   */
  acompanha?: string;
  /**
   * AS CAMADAS QUE O PLANO DESLIGA (segunda passada do estelar): a faixa
   * da zona habitável e as linhas de órbita dos sistemas planetários. De
   * perto a zona vira parede verde e as linhas riscam o quadro. Só
   * `false` desliga; ausente, vale o que as Camadas do Atlas dizem. No
   * JSON: `"camadas": {"zonaHabitavel": false, "orbitas": false}`.
   */
  camadas?: CamadasDoPlano;
  /** só os pontos do catálogo, sem a galáxia reconstruída, e quando ela acende (`amostra.ts`) */
  amostra?: AmostraDoPlano;
  /** anéis e textos por cima da imagem: o lugar do Sol, "Amostra", "Modelo" (`amostra.ts`) */
  marcas?: MarcaDoPlano[];
}

export interface CamadasDoPlano {
  zonaHabitavel?: boolean;
  orbitas?: boolean;
}

function legenda(valor: unknown, campo: string): ShotCaption {
  const c = objeto(valor, campo);
  const at = numero(c.em, `${campo}.em`);
  if (at < 0 || at >= 1) return erro(`${campo}.em`, 'deve estar entre 0 e 1 (exclusivo)');
  const dur = opcional(c.duracao, `${campo}.duracao`, numero);
  if (dur !== undefined && dur <= 0) return erro(`${campo}.duracao`, 'deve ser positiva');
  return {
    at,
    text: texto(c.texto, `${campo}.texto`),
    sub: opcional(c.subtexto, `${campo}.subtexto`, texto),
    en: opcional(c.en, `${campo}.en`, (valorEn, campoEn) => {
      const bloco = objeto(valorEn, campoEn);
      return {
        text: texto(bloco.texto, `${campoEn}.texto`),
        sub: opcional(bloco.subtexto, `${campoEn}.subtexto`, texto),
      };
    }),
    dur,
    bridge: opcional(c.ponte, `${campo}.ponte`, booleano),
  };
}

/** Ordem da lista é ordem de exibição; tempos absolutos continuam derivados em Journey. */
export function lerSequencia(
  dado: unknown,
  pontos: Readonly<Record<string, Vector3>> = {},
  numeros: Readonly<Record<string, number>> = {},
  /** o filme diz o que sabe nomear: nome fora disso é erro de montagem,
   *  em vez de um assunto mudo na tela */
  assuntoConhecido?: (nome: string) => boolean
): Shot[] {
  const planos = lista(objeto(dado, 'sequencia').planos, 'planos');
  if (!planos.length) return erro('planos', 'deve conter ao menos um plano');
  return Array.from(planos, (valor, i) => {
    const campo = `planos[${i}]`;
    const p = objeto(valor, campo);
    const lingua = p.olhar;
    if (lingua !== undefined && lingua !== 'frente' && lingua !== 'assunto' && lingua !== 'tras') {
      return erro(`${campo}.olhar`, 'deve ser frente, assunto ou tras');
    }
    const camera = lerPlanoDeCamera(p.camera, pontos, numeros);
    return {
      ...camera,
      acompanha: opcional(objeto(p.camera, `${campo}.camera`).acompanha, `${campo}.camera.acompanha`, texto),
      ...lerApoiosDoPlano(p, campo),
      nome: opcional(p.nome, `${campo}.nome`, texto),
      captions: opcional(p.legendas, `${campo}.legendas`, (v, c) =>
        Array.from(lista(v, c), (item, j) => legenda(item, `${c}[${j}]`))),
      target: opcional(p.assuntos, `${campo}.assuntos`, (v, c) =>
        Array.from(lista(v, c), (item, j) => {
          const nome = texto(item, `${c}[${j}]`);
          if (assuntoConhecido && !assuntoConhecido(nome)) {
            return erro(`${c}[${j}]`, `não nomeia nada que o filme saiba desenhar: “${nome}”`);
          }
          return nome;
        })),
      quiet: opcional(p.fundoSilencioso, `${campo}.fundoSilencioso`, booleano),
      dest: opcional(p.destino, `${campo}.destino`, texto),
      lingua,
      diasPorSegundo: opcional(p.relogio, `${campo}.relogio`, (v, c) => {
        const r = objeto(v, c).diasPorSegundo;
        const taxa = typeof r === 'string'
          ? (Object.hasOwn(numeros, r) ? numeros[r] : erro(`${c}.diasPorSegundo`, `não encontra o número “${r}”`))
          : r;
        return numero(taxa, `${c}.diasPorSegundo`);
      }),
      camadas: opcional(p.camadas, `${campo}.camadas`, (v, c) => {
        const o = objeto(v, c);
        for (const k of Object.keys(o)) {
          if (k !== 'zonaHabitavel' && k !== 'orbitas') erro(`${c}.${k}`, 'camada desconhecida (zonaHabitavel ou orbitas)');
        }
        return {
          zonaHabitavel: opcional(o.zonaHabitavel, `${c}.zonaHabitavel`, booleano),
          orbitas: opcional(o.orbitas, `${c}.orbitas`, booleano),
        };
      }),
      amostra: opcional(p.amostra, `${campo}.amostra`, (v, c) => lerAmostra(v, c, camera.dur)),
      marcas: opcional(p.marcas, `${campo}.marcas`, (v, c) => lerMarcas(v, c, camera.dur, pontos)),
      poloGalactico: opcional(p.polo, `${campo}.polo`, (v, c) => v === 'galaxia' || erro(c, 'só conhece "galaxia"')),
      lenteDeCinema: opcional(p.lenteDeCinema, `${campo}.lenteDeCinema`, (v, c) =>
        MODOS_DA_LENTE.find((m) => m === v) ?? erro(c, 'deve ser nenhuma, redonda, anamorfica ou hollywood')),
      fantasmasDaLente: opcional(p.fantasmasDaLente, `${campo}.fantasmasDaLente`, (v, c) =>
        typeof v === 'number' && v >= 0 && v <= 1 ? v : erro(c, 'deve ser um número de 0 a 1')),
    };
  });
}
