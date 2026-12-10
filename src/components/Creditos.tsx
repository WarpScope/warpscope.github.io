// ============================================================
// OS CRÉDITOS — a marca da Pipo Studio Labs, quem fez, o apoio e as
// fontes dos dados. Abre de Ajustes › Sessão, por dois botões: "Créditos"
// (do topo) e "♥ Apoiar" (já rolado até o apoio e com o foco nele, como o
// botão de apoio do menu do jogo irmão).
//
// É UMA GAVETA como as outras (`useGavetas`, nome `creditos`): abrir troca
// o painel de Ajustes por esta folha no mesmo lugar — "uma aberta por vez"
// vale para ela também — e o foco, o Tab preso e o Esc são os do
// `useDialogFocus`. O foco entra na própria caixa: é uma folha de leitura,
// e o primeiro controle dela é o e-mail, no meio do texto.
// ============================================================
import { useLayoutEffect, useRef } from 'react';
import { useDialogFocus } from '../lib/dialogFocus';
import { t } from '../lib/idioma';
import { EMAIL_DE_APOIO } from '../lib/apoio';
import { useIdioma } from '../hooks/useIdioma';
import { semMovimento } from '../hooks/useGavetas';
import { CabecalhoDoPainel } from './CabecalhoDoPainel';
import { MarcaPipo } from './MarcaPipo';
import { Glossario } from './Glossario';

/** as 13 fontes científicas, na ordem do rodapé da página de apresentação */
const FONTES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;

export function Creditos({
  aberto,
  ativo,
  onFechar,
  apoio,
  celular,
}: {
  /** desenhada (a aberta, ou a que está saindo) */
  aberto: boolean;
  /** o FECHAMENTO LÓGICO (`gaveta === 'creditos'`), para o foco */
  ativo: boolean;
  onFechar: () => void;
  /** aberta pelo "♥ Apoiar": rola até o apoio e põe o foco nele */
  apoio: boolean;
  /** alça de arrasto no cabeçalho — só na folha do celular */
  celular?: boolean;
}) {
  useIdioma();
  const dialogo = useDialogFocus('creditos', ativo, onFechar, { focoInicial: 'caixa' });
  const secaoDeApoio = useRef<HTMLElement>(null);

  // DEPOIS do foco do hook (mesmo componente, efeitos na ordem): o apoio
  // toma o foco e a FOLHA rola até ele — só a folha, nunca a página
  // (`scrollIntoView` rolaria também o HUD durante a entrada). Centrado na
  // parte que o cabeçalho preso não cobre; maior que ela, encosta no topo.
  useLayoutEffect(() => {
    const caixa = dialogo.ref.current;
    const secao = secaoDeApoio.current;
    if (!ativo || !apoio || !caixa || !secao) return;
    const cabecalho = caixa.querySelector<HTMLElement>('.hud-cabecalho')?.offsetHeight ?? 0;
    const c = caixa.getBoundingClientRect();
    const r = secao.getBoundingClientRect();
    const livre = c.height - cabecalho;
    caixa.scrollBy(0, r.top - (c.top + cabecalho) - Math.max(0, (livre - r.height) / 2));
    secao.focus({ preventScroll: true });
  }, [ativo, apoio, dialogo.ref]);

  if (!aberto) return null;

  const assunto = encodeURIComponent(t('creditos.apoio.assunto'));
  return (
    <div className="hud-cartao hud-dialogo creditos" aria-label={t('creditos.titulo')} {...dialogo}>
      <CabecalhoDoPainel
        titulo={t('creditos.titulo')}
        onFechar={onFechar}
        rotuloFechar={t('creditos.fechar')}
        celular={celular}
      />
      {/* toca uma vez a cada abertura: a folha desmonta ao fechar */}
      <div className="creditos-marca">
        <MarcaPipo tamanho={150} animar={!semMovimento()} />
      </div>
      <p className="creditos-autoria">
        <Glossario texto={t('creditos.autoria')} />
      </p>

      <section
        ref={secaoDeApoio}
        className="creditos-apoio"
        tabIndex={-1}
        aria-labelledby="creditos-apoio-titulo"
      >
        <h3 id="creditos-apoio-titulo" className="creditos-apoio-titulo">
          {t('creditos.apoio.titulo')}
        </h3>
        <p>
          <Glossario texto={t('creditos.apoio.texto')} />
        </p>
        <a className="creditos-apoio-link" href={`mailto:${EMAIL_DE_APOIO}?subject=${assunto}`}>
          {EMAIL_DE_APOIO}
        </a>
      </section>

      <section className="creditos-grupo" aria-labelledby="creditos-dados">
        <h3 id="creditos-dados" className="ajustes-grupo-titulo">
          {t('creditos.dados')}
        </h3>
        <ul className="creditos-lista">
          {FONTES.map((n) => (
            <li key={n}>
              <b>{t(`creditos.fonte${n}.nome`)}</b> — <Glossario texto={t(`creditos.fonte${n}`)} />
            </li>
          ))}
        </ul>
      </section>

      <section className="creditos-grupo" aria-labelledby="creditos-letras">
        <h3 id="creditos-letras" className="ajustes-grupo-titulo">
          {t('creditos.letras')}
        </h3>
        <ul className="creditos-lista">
          <li>
            <b>{t('creditos.letras.fontes.nome')}</b> — <Glossario texto={t('creditos.letras.fontes')} />
          </li>
          <li>
            <b>{t('creditos.letras.icones.nome')}</b> — <Glossario texto={t('creditos.letras.icones')} />
          </li>
        </ul>
      </section>
    </div>
  );
}
