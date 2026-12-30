import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import type { Director } from '../three/director';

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
