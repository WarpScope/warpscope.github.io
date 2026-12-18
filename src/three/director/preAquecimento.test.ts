// Serve: chão — o fim do filme (fase 'end') conta como filme para o
// segurador do roteiro, tanto quanto 'journey' conta (item 225)
// ============================================================
// A CODA NÃO É UM MODO DIFERENTE. `corpoPedidoPeloRoteiro` gate por
// fase antes de perguntar ao roteiro se o corpo já foi pedido — e até
// aqui só 'journey' passava a pergunta adiante. A legenda do
// encerramento ("pálido ponto azul") vive em 'end', e um corpo que o
// roteiro pediu não pode perder o segurador só porque o filme chegou
// ao fim de verdade — ver o cabeçalho do arquivo para o efeito medido.
// ============================================================
import { describe, expect, it } from 'vitest';
import {
  corpoEDestinoDoAtlas,
  corpoNaVizinhancaDoAtlas,
  corpoNoFocoDoAtlas,
  corpoPedidoPeloRoteiro,
  vizinhancaLiberada,
} from './preAquecimento';
import { APOIOS_DO_FILME } from '../cinematic/filmes/galactico/montar';

// 'earth' e 'moon' são preload do roteiro real (revelacao.json) — um t
// bem depois de qualquer início real confirma que o roteiro os pediu
// (o galáctico não solta ninguém: pedido até o fim).
const T_BEM_DEPOIS_DO_FILME = 1e6;

describe('o pedido do roteiro conta o fim do filme como filme', () => {
  it('em "end", um corpo que o roteiro pediu continua segurado — como em "journey"', () => {
    expect(APOIOS_DO_FILME.preAquecerCorpo(T_BEM_DEPOIS_DO_FILME, 'earth')).toBe(true);
    expect(corpoPedidoPeloRoteiro('journey', T_BEM_DEPOIS_DO_FILME, 'earth', APOIOS_DO_FILME)).toBe(true);
    expect(corpoPedidoPeloRoteiro('end', T_BEM_DEPOIS_DO_FILME, 'earth', APOIOS_DO_FILME)).toBe(true);
  });

  it('fora do filme (carregando, Atlas, voo livre) o pedido nunca segura, mesmo tarde', () => {
    for (const fase of ['loading', 'intro', 'free', 'atlas'] as const) {
      expect(corpoPedidoPeloRoteiro(fase, T_BEM_DEPOIS_DO_FILME, 'earth', APOIOS_DO_FILME)).toBe(false);
    }
  });
});

describe('o destino do Atlas é o foco SEM o pai da lua (peso de rede, 18/10)', () => {
  it('focado em Jano, Saturno segura os texels mas não é destino', () => {
    expect(corpoNoFocoDoAtlas('atlas', 'janus', 'saturn')).toBe(true);
    expect(corpoEDestinoDoAtlas('atlas', 'janus', 'saturn')).toBe(false);
    expect(corpoEDestinoDoAtlas('atlas', 'janus', 'janus')).toBe(true);
    expect(corpoEDestinoDoAtlas('journey', 'janus', 'janus')).toBe(false);
  });
});

describe('a vizinhança do foco é o sistema dele (peso de rede, 18/10)', () => {
  it('Saturno: as luas dele; Dione: o pai e as irmãs; nunca o próprio foco nem outro sistema', () => {
    expect(corpoNaVizinhancaDoAtlas('atlas', 'saturn', 'dione')).toBe(true);
    expect(corpoNaVizinhancaDoAtlas('atlas', 'dione', 'saturn')).toBe(true);
    expect(corpoNaVizinhancaDoAtlas('atlas', 'dione', 'rhea')).toBe(true);
    expect(corpoNaVizinhancaDoAtlas('atlas', 'earth', 'moon')).toBe(true);
    expect(corpoNaVizinhancaDoAtlas('atlas', 'dione', 'dione')).toBe(false);
    expect(corpoNaVizinhancaDoAtlas('atlas', 'saturn', 'io')).toBe(false);
    expect(corpoNaVizinhancaDoAtlas('atlas', 'earth', 'mars')).toBe(false);
    expect(corpoNaVizinhancaDoAtlas('free', 'earth', 'moon')).toBe(false);
    expect(corpoNaVizinhancaDoAtlas('atlas', null, 'moon')).toBe(false);
  });

  it('economia de dados nunca adianta; a tela de toque espera o foco inteiro', () => {
    expect(vizinhancaLiberada(false, false, false)).toBe(true);
    expect(vizinhancaLiberada(true, false, true)).toBe(false);
    expect(vizinhancaLiberada(false, true, false)).toBe(false);
    expect(vizinhancaLiberada(false, true, true)).toBe(true);
  });
});
