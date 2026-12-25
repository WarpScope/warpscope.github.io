// ============================================================
// Fachada dos shaders da Terra. Reexporta os símbolos por nome.
// Camadas: ar (`terra/arShaders.ts`) → nuvens (`terra/nuvensShaders.ts`) → superfície (`terra/superficieShaders.ts`).
// Os imports entre camadas apontam só para as anteriores nessa ordem.
// A conta de CPU do ar mora em `lib/atlas/arMedido.ts`.
// ============================================================
export { ESPALHAMENTO_MULTIPLO, caminhoDoSolNoAr, tabelaDoEspalhamentoMultiplo } from '../../lib/atlas/arMedido';
export {
  ATMOSFERA,
  ATMOSFERA_FRAG,
  ATMOSFERA_PROFUNDIDADE_FRAG,
  ATMOSFERA_VERT,
  GLSL_GUARDAS,
  RAZAO_CASCA_ATMOSFERA,
  comPesoDaFusao,
} from './terra/arShaders';
export { NUVEM_TERMINADOR, NUVENS_FRAG, NUVENS_PROFUNDIDADE_FRAG, NUVENS_VOLUME_FRAG, RAZAO_CASCA_NUVENS } from './terra/nuvensShaders';
export { TERRA_FRAG, TERRA_PROFUNDIDADE_FRAG, TERRA_VERT } from './terra/superficieShaders';
