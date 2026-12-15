import type { Chave } from './textos';

// As peças repetidas da página, tiradas do HTML de `public/sobre/index.html` (c5739c77).

/** Uma foto da fileira que vira um momento editorial no computador: a foto de um lado e, do outro, o texto. */
export type Editorial = { olho: Chave; titulo: Chave; texto: Chave; ver: Chave; lado: 'esquerda' | 'direita' };

export type Foto = { capitulo: string; id: string; classe: string; alt: Chave; legenda: Chave; ver: Chave; editorial?: Editorial };

/** Na ordem do documento: é a ordem da lupa. */
export const FOTOS: Foto[] = [
  // As pranchas: as de `palco` ficam empilhadas no palco do capítulo (Saturno tem duas, a Terra
  // três, na ordem dos botões); as outras vão para a fileira de baixo.
  { capitulo: 'sol', id: 'S04-sol-limbo', classe: 'palco', alt: 'sol.a1', legenda: 'sol.c1', ver: 'ver' },
  { capitulo: 'sol', id: 'S05-sol-superficie', classe: 'foto surge', alt: 'sol.a2', legenda: 'sol.c2', ver: 'ver' },
  { capitulo: 'sol', id: 'S06-sol-inteiro', classe: 'foto surge', alt: 'sol.a3', legenda: 'sol.c3', ver: 'ver' },
  { capitulo: 'saturno', id: 'S08-saturno', classe: 'palco', alt: 'saturno.a2', legenda: 'saturno.c2', ver: 'ver' },
  { capitulo: 'saturno', id: 'S07-aneis-contraluz', classe: 'palco', alt: 'saturno.a1', legenda: 'saturno.c1', ver: 'ver' },
  { capitulo: 'saturno', id: 'S09-hiperion', classe: 'foto surge', alt: 'saturno.a3', legenda: 'saturno.c3', ver: 'ver' },
  { capitulo: 'mundos', id: 'S10-jupiter', classe: 'palco', alt: 'mundos.a1', legenda: 'mundos.c1', ver: 'ver' },
  { capitulo: 'mundos', id: 'S13-lua-saturno', classe: 'foto surge', alt: 'mundos.a2', legenda: 'mundos.c2', ver: 'ver.curto' },
  { capitulo: 'mundos', id: 'S11-lua', classe: 'foto surge', alt: 'mundos.a3', legenda: 'mundos.c3', ver: 'ver.curto' },
  { capitulo: 'mundos', id: 'S12-marte', classe: 'foto surge', alt: 'mundos.a4', legenda: 'mundos.c4', ver: 'ver.curto' },
  { capitulo: 'estrelas', id: 'S14-betelgeuse', classe: 'palco', alt: 'estrelas.a1', legenda: 'estrelas.c1', ver: 'ver' },
  { capitulo: 'estrelas', id: 'S20-orion', classe: 'foto surge', alt: 'estrelas.a3', legenda: 'estrelas.c3', ver: 'ver',
    editorial: { olho: 'estrelas.ed.olho', titulo: 'estrelas.ed.titulo', texto: 'estrelas.ed.texto', ver: 'estrelas.ed.ver', lado: 'esquerda' } },
  { capitulo: 'galaxia', id: 'S16-via-lactea-angulo', classe: 'palco', alt: 'galaxia.a1', legenda: 'galaxia.c1', ver: 'ver' },
  { capitulo: 'galaxia', id: 'S18-buraco-negro', classe: 'foto surge', alt: 'galaxia.a2', legenda: 'galaxia.c2', ver: 'ver',
    editorial: { olho: 'galaxia.ed.olho', titulo: 'galaxia.ed.titulo', texto: 'galaxia.ed.texto', ver: 'galaxia.ed.ver', lado: 'direita' } },
  { capitulo: 'terra', id: 'S02-terra-montanhas', classe: 'palco', alt: 'terra.a1', legenda: 'terra.c1', ver: 'ver' },
  { capitulo: 'terra', id: 'S01-terra-alvorecer', classe: 'palco', alt: 'terra.a2', legenda: 'terra.c2', ver: 'ver' },
  { capitulo: 'terra', id: 'S03-terra-noite', classe: 'palco', alt: 'terra.a3', legenda: 'terra.c3', ver: 'ver' },
  { capitulo: 'honestidade', id: 'S22-produto', classe: 'palco', alt: 'selo.a1', legenda: 'selo.c1', ver: 'ver' },
];

/** O do Sol e o da galáxia tocam sobre a foto do palco; o da Terra e o de Saturno, na fileira (o da Terra é um momento editorial). */
export const VIDEOS: { poster: string; src: string; legenda?: Chave; cena: string; editorial?: Editorial }[] = [
  { poster: 'video/V1-sol.webp', src: 'video/V1-sol.mp4', cena: '?filme=solar&t=9&play=1' },
  { poster: 'video/V2-terra.webp', src: 'video/V2-terra.mp4', legenda: 'mov.c2', cena: '?filme=solar&t=75&play=1',
    editorial: { olho: 'terra.ed.olho', titulo: 'terra.ed.titulo', texto: 'terra.ed.texto', ver: 'terra.ed.ver', lado: 'esquerda' } },
  { poster: 'video/V3-saturno.webp', src: 'video/V3-saturno.mp4', legenda: 'mov.c3', cena: '?filme=solar&t=222&play=1' },
  { poster: 'video/V4-galaxia.webp', src: 'video/V4-galaxia.mp4', cena: '?t=144&play=1' },
];

export const CREDITOS: { fonte: string; texto: Chave }[] = [
  { fonte: 'NASA', texto: 'rod.c1' },
  { fonte: 'NOAA', texto: 'rod.c2' },
  { fonte: 'ESA / Gaia / DPAC', texto: 'rod.c3' },
  { fonte: 'AT-HYG v4.0 + HYG v4.4', texto: 'rod.c4' },
  { fonte: 'Rezaei Kh. et al. 2024', texto: 'rod.c5' },
  { fonte: 'Miville-Deschênes et al. 2017', texto: 'rod.c6' },
  { fonte: 'Reid et al. 2019 (BeSSeL)', texto: 'rod.c7' },
  { fonte: 'Anderson et al. 2014 (WISE)', texto: 'rod.c8' },
  { fonte: 'Edenhofer et al. 2024', texto: 'rod.c9' },
  { fonte: 'Thomas, Joseph & Ansty 2018', texto: 'rod.c10' },
  { fonte: 'Paul Schenk (LPI)', texto: 'rod.c11' },
  { fonte: 'Björn Jónsson', texto: 'rod.c12' },
  { fonte: 'SILSO / SIDC', texto: 'rod.c13' },
  { fonte: 'Airat · Chathura Buddhika', texto: 'rod.c14' },
];
