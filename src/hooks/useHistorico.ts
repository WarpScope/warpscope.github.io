// ============================================================
// O BOTÃO VOLTAR DO NAVEGADOR (e o F5): cada LUGAR da visita — a capa, um
// filme, o voo livre, um alvo do Atlas num degrau — é UMA entrada do
// histórico, e o endereço dela diz onde o visitante estava. Voltar leva ao
// lugar anterior; do primeiro lugar, sai do app como sempre saiu.
//
// O primeiro lugar fica com o endereço como chegou até o primeiro gesto: quem
// só abriu um link e recarrega reabre o link. O lugar vai inteiro no
// ENDEREÇO, nunca no `history.state`: os outros escritores da URL passam
// `null` ali. Desligado em `?shot=`, que é foto e não visita.
// ============================================================
import { useEffect, useEffectEvent, useRef } from 'react';
import { comOLugarDe } from '../three/director/abertura';

/** o lugar novo vira entrada depois disto parado: dois cliques (escolher e
 *  mergulhar) são um destino só */
const ASSENTA_MS = 600;
/** de quanto em quanto o endereço acompanha a câmera e o filme (o Safari recusa mais de 100 escritas em 30 s) */
const ESPELHO_MS = 2000;
/** lugar que muda sem um gesto até este tempo antes não foi escolha: corrige a entrada, não cria outra */
const VALIDADE_DO_GESTO_MS = 3000;

const daBarra = () => `${window.location.pathname}${window.location.search}`;
const semHash = (url: URL) => `${url.pathname}${url.search}`;

export function useHistorico({
  chave,
  urlDoLugar,
  voltarPara,
}: {
  /** o lugar de agora; `null` na carga */
  chave: string | null;
  /** o endereço que o reabre */
  urlDoLugar: () => URL;
  /** leva o app ao lugar de um endereço desta visita */
  voltarPara: (search: string) => void;
}) {
  /** o lugar da entrada em que o histórico está; `null` até o próximo gesto adotar o que estiver na tela */
  const daEntrada = useRef<string | null>(null);
  /** o endereço daquele lugar no último gesto, com a câmera como estava ANTES dele */
  const antesDoGesto = useRef('');
  const ultimoGesto = useRef(-Infinity);
  /** as preferências vivas: no `popstate` a barra já mostra o endereço velho */
  const busca = useRef('');

  const aoGesto = useEffectEvent((e: Event) => {
    if (chave === null) return;
    ultimoGesto.current = performance.now();
    busca.current = window.location.search;
    daEntrada.current ??= chave;
    // a roda não troca de lugar: quem a acompanha é o espelho
    if (e.type !== 'wheel' && daEntrada.current === chave) antesDoGesto.current = semHash(urlDoLugar());
  });

  const espelhar = useEffectEvent(() => {
    if (chave !== null && daEntrada.current === chave) {
      const agora = semHash(urlDoLugar());
      if (agora !== daBarra()) window.history.replaceState(null, '', agora);
    }
    busca.current = window.location.search;
  });

  const assentar = useEffectEvent(() => {
    if (daEntrada.current === null || daEntrada.current === chave) return;
    const novo = semHash(urlDoLugar());
    if (performance.now() - ultimoGesto.current < VALIDADE_DO_GESTO_MS) {
      window.history.replaceState(null, '', antesDoGesto.current);
      window.history.pushState(null, '', novo);
    } else window.history.replaceState(null, '', novo);
    daEntrada.current = chave;
    busca.current = window.location.search;
  });

  const aoVoltar = useEffectEvent(() => {
    daEntrada.current = null;
    const { pathname, search } = window.location;
    window.history.replaceState(null, '', `${pathname}${comOLugarDe(busca.current, search)}`);
  });

  const chegar = useEffectEvent(() => {
    // na carga não há a quem levar: o boot ainda vai ler a barra
    if (chave !== null) voltarPara(window.location.search);
  });

  useEffect(() => {
    const id = window.setTimeout(assentar, ASSENTA_MS);
    return () => window.clearTimeout(id);
  }, [chave]);

  useEffect(() => {
    busca.current = window.location.search;
    if (new URLSearchParams(busca.current).has('shot')) return;
    let espera = 0;
    // o véu do Atlas em curso leva uma troca de fase dentro: espera ela acabar
    const semVeu = () => {
      if (document.querySelector('.veu-atlas-em-curso')) espera = window.setTimeout(semVeu, 100);
      else chegar();
    };
    const voltar = () => {
      window.clearTimeout(espera);
      aoVoltar();
      semVeu();
    };
    const gestos = ['pointerdown', 'keydown', 'click', 'wheel'];
    const gesto = (e: Event) => aoGesto(e);
    for (const tipo of gestos) window.addEventListener(tipo, gesto, { capture: true, passive: true });
    window.addEventListener('popstate', voltar);
    // a aba que o telefone manda para trás pode ser descartada e recarregada
    document.addEventListener('visibilitychange', espelhar);
    const relogio = window.setInterval(espelhar, ESPELHO_MS);
    return () => {
      for (const tipo of gestos) window.removeEventListener(tipo, gesto, { capture: true });
      window.removeEventListener('popstate', voltar);
      document.removeEventListener('visibilitychange', espelhar);
      window.clearInterval(relogio);
      window.clearTimeout(espera);
    };
  }, []);
}
