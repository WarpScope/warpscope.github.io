import { Fragment, useEffect, useState } from 'react';
import type { RefObject } from 'react';
import type { Director } from '../three/director';
import { t } from '../lib/idioma';
import type { ChaveDeTexto } from '../lib/idioma';

const RELEITURA_MS = 200;

/** A que velocidade a tecla voa daqui — ela muda com o lugar e com a roda. */
export function VelocidadeDoVoo({ director }: { director: RefObject<Director | null> }) {
  const [texto, setTexto] = useState('');
  useEffect(() => {
    const ler = () => setTexto(director.current?.velocidadeDoVoo ?? '');
    const relogio = window.setInterval(ler, RELEITURA_MS);
    return () => window.clearInterval(relogio);
  }, [director]);
  return <span className="free-hint-velocidade">{texto}</span>;
}

const GESTOS_DO_TOQUE: readonly ChaveDeTexto[] = [
  'dica.toque.olhar',
  'dica.toque.visitar',
  'dica.toque.avancar',
  'dica.toque.recuar',
  'dica.toque.ritmo',
  'dica.toque.parar',
];

/**
 * A DICA DO VOO NO CELULAR: os gestos, até a primeira vez que o visitante
 * pilota com dois dedos. Daí em diante ela só aparece enquanto ele pilota,
 * com o sentido e a velocidade, e some quando ele solta.
 */
export function DicaDoVooNoToque({ director }: { director: RefObject<Director | null> }) {
  const [pilotagem, setPilotagem] = useState({ texto: '', agora: false });
  useEffect(() => {
    const ler = () => {
      const texto = director.current?.pilotagemComOsDedos ?? '';
      // ao soltar, o último texto fica para a caixa apagar com ele dentro
      setPilotagem((antes) => {
        const depois = { texto: texto || antes.texto, agora: texto !== '' };
        return depois.texto === antes.texto && depois.agora === antes.agora ? antes : depois;
      });
    };
    const relogio = window.setInterval(ler, RELEITURA_MS);
    return () => window.clearInterval(relogio);
  }, [director]);
  const { texto, agora } = pilotagem;
  return (
    <div className={`free-hint free-hint-toque${texto && !agora ? ' apagada' : ''}`}>
      {texto ||
        GESTOS_DO_TOQUE.map((chave) => (
          <Fragment key={chave}>
            <span className="free-hint-gesto">{t(chave)}</span>{' '}
          </Fragment>
        ))}
    </div>
  );
}
