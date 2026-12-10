import { createRoot, hydrateRoot } from 'react-dom/client';
import './sobre.css';
import '../hud/dica.css';
import Pagina from './Pagina.tsx';

// A página de apresentação (sobre/index.html): entrada própria do build, sem nada do app.
const raiz = document.getElementById('raiz')!;
const html = document.documentElement;
if (raiz.hasChildNodes()) {
  // Build: o HTML já chega desenhado na língua do arquivo (`index.html` en, `pt.html` pt).
  const doArquivo = html.lang.startsWith('pt') ? 'pt' : 'en';
  // Se a escada do <head> pediu a outra língua, o `location.replace` já está a caminho:
  // montar aqui guardaria a língua errada e o arquivo de destino mandaria de volta.
  if ((html.dataset.lingua ?? doArquivo) === doArquivo) hydrateRoot(raiz, <Pagina linguaInicial={doArquivo} />);
} else {
  // Dev (sem `pt.html`): a escada do <head> deixou a língua em `data-lingua`.
  createRoot(raiz).render(<Pagina linguaInicial={html.dataset.lingua === 'pt' ? 'pt' : 'en'} />);
}
