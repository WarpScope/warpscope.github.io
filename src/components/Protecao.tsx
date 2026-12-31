// ============================================================
// A PROTEÇÃO CONTRA FALHA DA INTERFACE — sem ela, um erro de desenho em
// qualquer peça do React desmonta o App inteiro e deixa a tela vazia, com a
// cena junto. Em volta de cada painel (App.tsx), some só o painel e a viagem
// segue; em volta do App (main.tsx), entra a placa com o "Tentar novamente".
//
// Só vê erro de DESENHO e de efeito. O que quebra num clique ou no quadro da
// cena não desmonta nada, e segue pelo caminho de sempre (a `TelaDeCarga`).
// ============================================================
import { Component, useLayoutEffect, type ReactNode } from 'react';
import { enderecoDaApresentacao, idiomaAtual, t } from '../lib/idioma';

type Props = {
  children: ReactNode;
  /** o que está à mostra: mudou depois de uma falha (outro painel, outro astro), tenta desenhar de novo */
  mostrando?: string;
  /** o que entra no lugar do que falhou; ausente, nada */
  placa?: (erro: string) => ReactNode;
};
type Estado = { erro: string | null };

export class Protecao extends Component<Props, Estado> {
  state: Estado = { erro: null };

  static getDerivedStateFromError(erro: unknown): Estado {
    return { erro: String(erro) };
  }

  componentDidUpdate(antes: Props, estado: Estado) {
    if (estado.erro !== null && this.state.erro !== null && antes.mostrando !== this.props.mostrando) {
      this.setState({ erro: null });
    }
  }

  render() {
    const { erro } = this.state;
    return erro === null ? this.props.children : (this.props.placa?.(erro) ?? null);
  }
}

/** a interface inteira caiu: a mesma placa da falha em voo, com a saída para a apresentação */
export function PlacaDeFalha({ erro }: { erro: string }) {
  // caindo antes de o App montar, a antessala do index.html ainda está por cima
  useLayoutEffect(() => {
    document.getElementById('antessala')?.remove();
    document.documentElement.classList.remove('antessala-ligada');
  }, []);
  return (
    <div className="hud-root">
      <div className="tc-falha" role="alert">
        <div className="title-kicker">{t('hud.falhaEmVoo')}</div>
        <div className="title-big error-title">{t('hud.falhaEmVooTitulo')}</div>
        <div className="tc-falha-detalhe">{t('hud.falhaEmVooNota')}</div>
        <details className="tc-falha-tecnico">
          <summary>{t('hud.falhaDetalhes')}</summary>
          {erro}
        </details>
        <div className="title-rule tc-falha-regua" />
        <div className="tc-caiu-botoes">
          <button className="hud-btn" onClick={() => window.location.reload()}>
            <span>{t('hud.tentarNovamente')}</span>
          </button>
          <a className="hud-btn" href={enderecoDaApresentacao(idiomaAtual())}>
            <span>{t('hud.quedaVoltar')}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
