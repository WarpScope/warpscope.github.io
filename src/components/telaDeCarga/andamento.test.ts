// Serve: chão — a capa da chegada pela Terra não apresenta um céu sem planeta quando a rede cai (15/12)
import { describe, expect, it } from 'vitest';
import { saidaDaChegada } from './andamento';

const quadro = (q: Partial<Parameters<typeof saidaDaChegada>[0]> & { mostra?: boolean }) =>
  saidaDaChegada({
    acabou: true,
    semTrava: true,
    caiu: false,
    passouTetoDaCena: true,
    passouTetoDeSeguranca: true,
    inteira: () => false,
    mostravel: () => q.mostra ?? false,
    semFolga: () => false,
    ...q,
  });

describe('a saída da capa na chegada pela Terra', () => {
  it('o teto de segurança sem a Terra desenhada cai no estado recuperável; desenhada, sai como sempre', () => {
    expect(quadro({ mostra: false })).toBe('caiu');
    expect(quadro({ mostra: true })).toBe('sai');
    expect(quadro({ mostra: false, passouTetoDeSeguranca: false })).toBe('espera');
  });

  it('do estado recuperável sai sozinha quando a Terra se desenha com o motor sem trava', () => {
    expect(quadro({ caiu: true, mostra: false })).toBe('caiu');
    expect(quadro({ caiu: true, mostra: true, semTrava: false })).toBe('caiu');
    expect(quadro({ caiu: true, mostra: true })).toBe('sai');
  });
});
