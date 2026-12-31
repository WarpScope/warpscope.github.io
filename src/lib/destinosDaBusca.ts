// ============================================================
// A LISTA FECHADA de destinos da busca vazia (Lote 6, PLAN-UI.md §3.4)
// — portas fixas para quem abre a busca sem saber o que digitar.
// Cada linha aqui é um NOME OU ID que a própria busca já resolve por
// degrau exato (`resolverFoco`, o mesmo motor do "?foco="); este
// arquivo não monta índice novo nem busca em outro lugar — só aponta a
// consulta certa e confia no que já existe (o índice que a paleta já
// tem em mãos).
//
// UM DESTINO QUE NÃO RESOLVER NÃO APARECE, em silêncio: a alternativa
// (um cartão sem entrada real por trás) seria pior que um cartão a
// menos. `destinosDaBusca.test.ts` é quem denuncia qual sumiu.
// ============================================================
import { resolverFoco } from './buscaEstrelas';
import type { EntradaDaBusca, IndiceEstrelas } from './buscaEstrelas';
import { sistemaDaEstrela } from './exoplanetas';

export type CategoriaDeDestino = 'sistema' | 'estrelas' | 'galaxia';

export interface Destino {
  id: string;
  categoria: CategoriaDeDestino;
  entrada: EntradaDaBusca;
  /** distância de chegada em raios do corpo — só os do sistema; `0` é o
   *  degrau do corpo no quadro dele, sem distância pinada */
  raios?: number;
}

/**
 * Categoria, ID (a chave de `busca.destino.<id>` e de `previas/<id>.webp`)
 * e a CONSULTA que resolve contra o índice — id de camada para um corpo,
 * nome canônico para uma estrela, id da tabela para um lugar. A ORDEM É
 * A DA TABELA DO PLANO: dentro de cada categoria, o primeiro é o
 * principal (o cartão grande).
 */
const LISTA: readonly {
  id: string;
  categoria: CategoriaDeDestino;
  consulta: string;
  /** a MESMA distância em que a prévia do cartão foi tirada (`d` da tabela
   *  de `scripts/visual/previas-de-destino.mjs`): o cartão leva aonde a
   *  imagem dele mostra. Mexeu lá, mexa aqui. */
  raios?: number;
}[] = [
  { id: 'earth', categoria: 'sistema', consulta: 'earth', raios: 4 },
  { id: 'moon', categoria: 'sistema', consulta: 'moon', raios: 4 },
  { id: 'mars', categoria: 'sistema', consulta: 'mars', raios: 4 },
  { id: 'jupiter', categoria: 'sistema', consulta: 'jupiter', raios: 7 },
  // SATURNO EM `raios: 0` (12/11/2026): o degrau do corpo no quadro dele,
  // o dos anéis (`quadroDePerto`), que se mede na tela de cada um — a 12
  // raios fixos o planeta ficava pequeno no desktop com a ficha aberta
  { id: 'saturn', categoria: 'sistema', consulta: 'saturn', raios: 0 },
  { id: 'pluto', categoria: 'sistema', consulta: 'pluto', raios: 5 },
  // A PRIMEIRA SONDA (pilar 4, 12/11/2026): a mais longe, no quadro de
  // chegada dela — o Sol e os planetas do outro lado (sem `raios`)
  { id: 'voyager-1', categoria: 'sistema', consulta: 'voyager-1' },
  // O PRIMEIRO COMETA (pilar 4, 12/11/2026): Halley, no quadro de chegada
  // dele — o Sol de um lado, o núcleo do outro (sem `raios`)
  { id: 'halley', categoria: 'sistema', consulta: 'halley' },
  // AS ESTRELAS EM `raios: 0` (31/12/2026, escolha dele): o cartão chega já
  // perto, com a estrela enchendo o quadro — antes parava num ponto de luz
  { id: 'sirius', categoria: 'estrelas', consulta: 'Sirius', raios: 0 },
  { id: 'betelgeuse', categoria: 'estrelas', consulta: 'Betelgeuse', raios: 0 },
  { id: 'rigil-kentaurus', categoria: 'estrelas', consulta: 'Rigil Kentaurus', raios: 0 },
  // O PRIMEIRO SISTEMA PLANETÁRIO (12/11/2026): os sete de TRAPPIST-1,
  // no quadro de chegada do sistema — a anfitriã que o catálogo não
  // nomeia entra na lista pela `comAnfitrias`, como no app
  { id: 'trappist-1', categoria: 'estrelas', consulta: 'TRAPPIST-1' },
  // A ESTRELA QUE PESA O BURACO NEGRO (13/11/2026): S2 é um LUGAR da
  // tabela (`lugaresDoFilme.ts`), mas é uma estrela — mora aqui, na
  // chegada da órbita, com as outras estrelas S em volta do buraco
  { id: 's2', categoria: 'estrelas', consulta: 's2' },
  // OS LUGARES DO CÉU (céu profundo, 12/11/2026): a galáxia de fora
  // abre a aba (o cartão grande); depois o endereço do Sol, os lugares
  // perto de casa e, por último, os dois que ficam do outro lado do centro.
  // A NEBULOSA DE ÓRION ganhou cartão em 13/11/2026, quando o gás dela
  // passou a ser desenhado (`world/nebulosaDeOrion.ts`)
  { id: 'via-lactea', categoria: 'galaxia', consulta: 'via-lactea' },
  { id: 'nosso-lugar', categoria: 'galaxia', consulta: 'nosso-lugar' },
  // AS PLÊIADES NO DEGRAU DE PERTO (31/12/2026, escolha dele): dá para
  // contar as nove e ler o nome de cada uma (`raioDePertoPc` da tabela)
  { id: 'pleiades', categoria: 'galaxia', consulta: 'pleiades', raios: 0 },
  { id: 'hyades', categoria: 'galaxia', consulta: 'hyades' },
  { id: 'nebulosa-de-orion', categoria: 'galaxia', consulta: 'nebulosa-de-orion' },
  // SAGITTARIUS A✱ EM `raios: 0` (14/11/2026): a prévia do cartão é o
  // buraco de perto (`ver: 'corpo'`), e sem isto o clique parava na
  // galáxia inteira a 6 kpc — a vista da Via Láctea tem cartão próprio
  { id: 'sagittarius-a', categoria: 'galaxia', consulta: 'sagittarius-a', raios: 0 },
  { id: 'ana-de-sagitario', categoria: 'galaxia', consulta: 'ana-de-sagitario' },
  // AS VIZINHAS (pilar 3, 12/11/2026): além da nossa galáxia, a maior
  // companheira e a grande espiral do lado
  { id: 'grande-nuvem-de-magalhaes', categoria: 'galaxia', consulta: 'grande-nuvem-de-magalhaes' },
  { id: 'andromeda', categoria: 'galaxia', consulta: 'andromeda' },
];

/**
 * A CHEGADA DE UM DESTINO (14/11/2026), pelo id do corpo ou do lugar: a
 * distância em raios da tabela acima (`0` = o degrau do corpo, sem pino),
 * ou `undefined` para quem chega no enquadramento de sempre. É a ÚNICA
 * fonte de "aonde este destino chega": o cartão, a busca digitada e o
 * duplo clique no céu a consultam, e por isso chegam ao mesmo quadro —
 * antes só o cartão sabia, e "Sgr A" + Enter parava na galáxia inteira.
 */
export function chegadaDoDestino(id: string): number | undefined {
  return LISTA.find((l) => l.id === id)?.raios;
}

/** sonda, cometa e exoplaneta têm quadro de chegada próprio — o vizinho grande junto */
const CLASSES_COM_QUADRO_PROPRIO = ['sonda', 'cometa', 'cometa interestelar', 'exoplaneta'];

/**
 * A chegada de uma entrada da busca. UM MUNDO SE VÊ DE PERTO (27/12/2026):
 * quem não está na tabela chega no degrau do corpo dele (`0`) — antes caía
 * na vista da órbita, e "Netuno" + Enter mostrava um mapa com o planeta a
 * três milésimos de pixel. Uma estrela também (31/12/2026, escolha dele): é o
 * lugar do botão "Aproximar", que segue valendo para quem clica no céu.
 */
export function chegadaDaEntrada(entrada: EntradaDaBusca): number | undefined {
  if (entrada.tipo === 'corpo') {
    const { id, classe } = entrada.corpo;
    return chegadaDoDestino(id) ?? (CLASSES_COM_QUADRO_PROPRIO.includes(classe) ? undefined : 0);
  }
  if (entrada.tipo === 'lugar') return chegadaDoDestino(entrada.lugar.id);
  // a que tem planetas chega no quadro do sistema, com as órbitas inteiras
  return sistemaDaEstrela(entrada.estrela.n) ? undefined : 0;
}

/**
 * Os destinos de UMA categoria, resolvidos contra o índice recebido —
 * o mesmo que a paleta já tem em mãos, nunca um segundo.
 */
export function destinosDaBusca(
  indice: IndiceEstrelas,
  categoria: CategoriaDeDestino
): Destino[] {
  const destinos: Destino[] = [];
  for (const linha of LISTA) {
    if (linha.categoria !== categoria) continue;
    const achado = resolverFoco(linha.consulta, indice);
    if (!achado) continue;
    destinos.push({ id: linha.id, categoria, entrada: achado.entrada, raios: linha.raios });
  }
  return destinos;
}
