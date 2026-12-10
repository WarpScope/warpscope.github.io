import { Artigos, Capitulo, Quadro, type Fotos } from './Capitulo';

/** Do "Por que é diferente" à galáxia: os capítulos antes dos filmes. */
export function Capitulos(fotos: Fotos) {
  const { t, lingua } = fotos;
  return (
    <>
      <Capitulo id="diferente" t={t} lingua={lingua} olho="dif.olho" titulo="dif.titulo" paragrafos={['dif.p1']} ceu>
        <Artigos t={t} lingua={lingua} prefixo="dif" />
      </Capitulo>

      <Capitulo id="sol" t={t} lingua={lingua} olho="sol.olho" titulo="sol.titulo" paragrafos={['sol.p1', 'sol.p2']}
        fichas={['sol.f1', 'sol.f2', 'sol.f3']}>
        <Quadro capitulo="sol" {...fotos} />
      </Capitulo>

      <Capitulo id="terra" t={t} lingua={lingua} olho="terra.olho" titulo="terra.titulo" paragrafos={['terra.p1', 'terra.p2']}
        fichas={['terra.f1', 'terra.f2', 'terra.f3', 'terra.f4']}>
        <Quadro capitulo="terra" {...fotos} />
      </Capitulo>

      <Capitulo id="saturno" t={t} lingua={lingua} olho="saturno.olho" titulo="saturno.titulo" paragrafos={['saturno.p1', 'saturno.p2']}
        fichas={['saturno.f1', 'saturno.f2', 'saturno.f3']}>
        <Quadro capitulo="saturno" {...fotos} />
      </Capitulo>

      <Capitulo id="mundos" t={t} lingua={lingua} olho="mundos.olho" titulo="mundos.titulo" paragrafos={['mundos.p1', 'mundos.p2']}
        fichas={['mundos.f1', 'mundos.f2', 'mundos.f3', 'mundos.f4', 'mundos.f5', 'mundos.f6']}>
        <Quadro capitulo="mundos" {...fotos} />
      </Capitulo>

      <Capitulo id="estrelas" t={t} lingua={lingua} olho="estrelas.olho" titulo="estrelas.titulo" paragrafos={['estrelas.p1', 'estrelas.p2']}
        fichas={['estrelas.f1', 'estrelas.f2', 'estrelas.f3', 'estrelas.f4']}>
        <Quadro capitulo="estrelas" {...fotos} />
      </Capitulo>

      <Capitulo id="galaxia" t={t} lingua={lingua} olho="galaxia.olho" titulo="galaxia.titulo" paragrafos={['galaxia.p1', 'galaxia.p2']}
        fichas={['galaxia.f1', 'galaxia.f2', 'galaxia.f3']}>
        <Quadro capitulo="galaxia" {...fotos} />
      </Capitulo>
    </>
  );
}

/** Depois dos filmes: o Selo e "Por dentro". */
export function CapitulosDoFim(fotos: Fotos) {
  const { t, lingua } = fotos;
  return (
    <>
      <Capitulo id="honestidade" t={t} lingua={lingua} olho="selo.olho" titulo="selo.titulo" paragrafos={['selo.p1', 'selo.p2']}>
        <Quadro capitulo="honestidade" {...fotos} />
      </Capitulo>

      <Capitulo id="tecnica" t={t} lingua={lingua} olho="tec.olho" titulo="tec.titulo" paragrafos={['tec.p1']} ceu>
        <Artigos t={t} lingua={lingua} prefixo="tec" />
      </Capitulo>
    </>
  );
}
