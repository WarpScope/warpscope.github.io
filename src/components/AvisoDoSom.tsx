import { useEffect, useState } from 'react';
import { t } from '../lib/idioma';

const NO_AR_MS = 6000;

/**
 * O AVISO DE QUEM LIGOU O SOM (filme `luz`): que a voz é sintética e em
 * inglês, e por que ainda não se ouve nada. Dura uns segundos e mora ACIMA da
 * legenda, na coluna ancorada embaixo: entrar e sair não a tira do lugar.
 * Com `espera` (a primeira cena por chegar, ou o filme por começar) ele fica
 * guardado: os segundos só contam com a imagem na tela.
 */
export function AvisoDoSom({
  voz,
  musica,
  parado,
  acelerado,
  espera,
}: {
  voz: boolean;
  musica: boolean;
  parado: boolean;
  acelerado: boolean;
  espera: boolean;
}) {
  const [som, setSom] = useState<{ voz: boolean; musica: boolean; ligou: 'voz' | 'musica' | null }>({
    voz: false,
    musica: false,
    ligou: null,
  });
  if (som.voz !== voz || som.musica !== musica) {
    const novo = voz && !som.voz ? 'voz' : musica && !som.musica ? 'musica' : null;
    // ligar a música logo depois não apaga o que a voz ainda está dizendo
    setSom({ voz, musica, ligou: som.ligou === 'voz' && voz ? 'voz' : novo });
  }
  useEffect(() => {
    if (!som.ligou || espera) return;
    const fim = window.setTimeout(() => setSom((s) => ({ ...s, ligou: null })), NO_AR_MS);
    return () => window.clearTimeout(fim);
  }, [som, espera]);

  const mudo = acelerado ? t('som.soANormal') : parado ? t('som.comOFilme') : null;
  const partes =
    som.ligou === 'voz' ? [t('som.vozLigada'), mudo] : som.ligou === 'musica' && mudo ? [t('som.musicaLigada'), mudo] : [];
  const texto = espera ? '' : partes.filter(Boolean).join(' · ');
  return (
    <div role="status">
      {texto && (
        <div className="free-hint filme-aviso-do-som veu-legivel">
          <span className="veu-sombra" aria-hidden="true">
            {texto}
          </span>
          <span>{texto}</span>
        </div>
      )}
    </div>
  );
}
