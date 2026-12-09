import { createRoot } from 'react-dom/client';
import './sobre.css';
import Pagina from './Pagina.tsx';

// A página de apresentação (sobre/index.html): entrada própria do build, sem nada do app.
createRoot(document.getElementById('raiz')!).render(<Pagina />);
