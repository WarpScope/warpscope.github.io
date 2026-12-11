import type { EscolhaDeQualidade, QualityLevel } from '../core/engine';
import type { CargaDoMundo } from './carregamento';

interface Etapas {
  montar: (sinal: AbortSignal) => Promise<CargaDoMundo>;
  preparar: (carga: CargaDoMundo, sinal: AbortSignal) => Promise<boolean>;
  instalar: (carga: CargaDoMundo, controle: AbortController) => void;
  descartar: (carga: CargaDoMundo) => void;
  publicar: () => void;
  reverter: (tier: QualityLevel, escolha: EscolhaDeQualidade) => void;
}

/** O controle identifica um pedido mesmo quando o visitante volta ao
 * mesmo nível. Depois de instalado, o mundo passa a ser dono do sinal. */
export class TrocaDeMundo {
  auto = false;
  private pedido: { chave: string; controle: AbortController } | null = null;

  get pendente() {
    return this.pedido?.chave ?? null;
  }

  escolher(escolha: EscolhaDeQualidade, sugestao?: QualityLevel) {
    this.auto = escolha === 'auto';
    return escolha === 'auto' ? sugestao : escolha;
  }

  cancelar() {
    const anterior = this.pedido;
    this.pedido = null;
    anterior?.controle.abort();
  }

  async executar(chave: string, naTela: string | null, anterior: QualityLevel, etapas: Etapas) {
    if (this.pendente === chave) return;
    this.cancelar();
    if (chave === naTela) {
      etapas.publicar();
      return;
    }
    const controle = new AbortController();
    const { signal } = controle;
    this.pedido = { chave, controle };
    etapas.publicar();
    let carga: CargaDoMundo | undefined;
    try {
      carga = await etapas.montar(signal);
      if (signal.aborted) return;
      const pronta = await etapas.preparar(carga, signal);
      if (signal.aborted) return;
      if (!pronta) throw new Error('a preparação do mundo foi interrompida');
      etapas.instalar(carga, controle);
      carga = undefined;
      this.pedido = null;
    } catch (erro) {
      if (signal.aborted) return;
      this.cancelar();
      console.warn('[troca de tier] o mundo novo não montou; segue o de antes.', erro);
      etapas.reverter(anterior, this.auto ? 'auto' : anterior);
      return;
    } finally {
      if (carga) etapas.descartar(carga);
    }
    etapas.publicar();
  }
}
