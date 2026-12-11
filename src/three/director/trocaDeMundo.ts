import type { EscolhaDeQualidade, QualityLevel } from '../core/engine';
import type { CargaDoMundo } from './carregamento';

interface Etapas {
  montar: (sinal: AbortSignal) => Promise<CargaDoMundo>;
  preparar: (carga: CargaDoMundo, sinal: AbortSignal) => Promise<boolean>;
  /** chama `assumir` antes do primeiro ponteiro trocar: dali em diante a
   * carga e o sinal são do mundo na tela, mesmo que a instalação lance */
  instalar: (carga: CargaDoMundo, controle: AbortController, assumir: () => void) => void;
  descartar: (carga: CargaDoMundo) => void;
  publicar: () => void;
  reverter: (tier: QualityLevel, escolha: EscolhaDeQualidade) => void;
}

/** O controle identifica um pedido mesmo quando o visitante volta ao
 * mesmo nível. Depois de instalado, o mundo passa a ser dono do sinal. */
export class TrocaDeMundo {
  auto = false;
  private pedido: { chave: string; controle: AbortController } | null = null;
  /** níveis cuja montagem falhou nesta sessão: o Auto não os pede de novo
   * (senão remontaria o mundo a cada janela de medida); a escolha manual
   * ainda tenta, e o sucesso apaga a marca */
  private falhou = new Set<QualityLevel>();

  get pendente() {
    return this.pedido?.chave ?? null;
  }

  escolher(escolha: EscolhaDeQualidade, sugestao?: QualityLevel) {
    this.auto = escolha === 'auto';
    if (escolha !== 'auto') return escolha;
    return sugestao !== undefined && this.falhou.has(sugestao) ? undefined : sugestao;
  }

  cancelar() {
    const anterior = this.pedido;
    this.pedido = null;
    anterior?.controle.abort();
  }

  async executar(tier: QualityLevel, chave: string, naTela: string | null, anterior: QualityLevel, etapas: Etapas) {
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
    let assumido = false;
    const assumir = () => {
      assumido = true;
      carga = undefined;
      this.pedido = null;
      this.falhou.delete(tier);
    };
    try {
      carga = await etapas.montar(signal);
      if (signal.aborted) return;
      const pronta = await etapas.preparar(carga, signal);
      if (signal.aborted) return;
      if (!pronta) throw new Error('a preparação do mundo foi interrompida');
      etapas.instalar(carga, controle, assumir);
      assumir();
    } catch (erro) {
      if (assumido) {
        // o mundo novo já é o da tela: nem o sinal nem a carga nem o nível são desfeitos
        console.warn('[troca de tier] o mundo novo entrou na tela, mas a instalação lançou.', erro);
        etapas.publicar();
        return;
      }
      if (signal.aborted) return;
      this.cancelar();
      this.falhou.add(tier);
      console.warn('[troca de tier] o mundo novo não montou; segue o de antes.', erro);
      etapas.reverter(anterior, this.auto ? 'auto' : anterior);
      return;
    } finally {
      if (carga) etapas.descartar(carga);
    }
    etapas.publicar();
  }
}
