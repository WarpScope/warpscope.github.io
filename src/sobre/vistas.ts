import type { Lingua } from './textos';

// Receita de cada foto: o link que abre a mesma vista no app (sem `shot`, com o HUD).
export const VISTAS: Partial<Record<string, string>> = {
  'S00-abertura': 'atlas=1&foco=terra&ver=corpo&q=cinema&noorbitas=1&d=1.064&lente=redonda&cam=0.319379,-0.5488852,-0.6721628,0.3806826,1.186824,1&jd=2461382.548',
  'S01-terra-alvorecer': 'atlas=1&foco=terra&ver=corpo&d=1.064&q=cinema&noorbitas=1&lente=redonda&cam=0.3295965,-0.6266055,-0.6314882,0.3161554,1.117011,1&jd=2461382.548',
  'S02-terra-montanhas': 'atlas=1&foco=terra&ver=corpo&q=cinema&noorbitas=1&d=1.064&cam=0.493269,-0.5366807,-0.2367971,0.642329,0.9075712,1&jd=2461382.9375',
  'S03-terra-noite': 'atlas=1&foco=terra&ver=corpo&q=cinema&noorbitas=1&d=1.3&cam=0.4862817,0.5585122,0.6499996,0.1705715,1.052169,1&jd=2461383.16',
  'S04-sol-limbo': 'atlas=1&foco=sol&ver=corpo&q=cinema&noorbitas=1&d=2&cam=7.632783e-17,-4.163336e-17,-0.9025498,0.4305855,0.5061455,0.4497996&jd=2460585.0',
  'S05-sol-superficie': 'atlas=1&foco=sol&ver=corpo&q=cinema&noorbitas=1&d=2&cam=-5.551115e-17,-2.775558e-17,0.6495134,0.7603501,0.1745329,0.4497996&jd=2460585.0',
  'S06-sol-inteiro': 'atlas=1&foco=sun&ver=corpo&q=cinema&noorbitas=1&d=4&jd=2460585.0',
  'S07-aneis-contraluz': 'atlas=1&foco=saturno&ver=aneis&q=cinema&noorbitas=1&lente=redonda&d=0.2283&cam=-0.04786954,0.3265049,-0.9439374,0.009235257,0,1&anel=115.2760468&jd=2457920.0',
  'S08-saturno': 'atlas=1&foco=saturn&ver=corpo&q=cinema&noorbitas=1&d=4&jd=2457920.0&cam=0.1568018,0.6194842,0.5359565,0.5517274,0,1',
  'S09-hiperion': 'atlas=1&foco=hiperion&ver=corpo&d=2.4&q=cinema&noorbitas=1&cam=0.06959791,-0.01070852,0.0002879065,0.9975176,0,1&jd=2461388.95',
  'S10-jupiter': 'atlas=1&foco=jupiter&ver=corpo&d=1.8&q=cinema&noorbitas=1&cam=0,0,0,1,0,1&jd=2461041.5008692136',
  'S11-lua': 'atlas=1&foco=lua&ver=corpo&d=1.8&q=cinema&noorbitas=1&cam=0.1395813,0.1024788,0.02378854,0.9846061,0,1&jd=2461041.5008692136',
  'S12-marte': 'atlas=1&foco=mars&ver=corpo&d=1.9&q=cinema&noorbitas=1&cam=0,0,0,1,0,1&jd=2461041.5008692136',
  'S13-lua-saturno': 'atlas=1&foco=mimas&ver=corpo&d=2&q=cinema&noorbitas=1&cam=0,0,0,1,0,1&jd=2461041.5008692136',
  'S14-betelgeuse': 'atlas=1&foco=betelgeuse&ver=corpo&q=cinema&noorbitas=1&jd=2461041.5008692136',
  'S16-via-lactea-angulo': 'pos=-1846.3,-8283.2,14969.4&look=-447.2,-7118.5,-3943.2&fov=60&q=cinema',
  'S18-buraco-negro': 'atlas=1&foco=sagittarius-a&ver=corpo&q=cinema&noorbitas=1&jd=2461041.5008692136',
  'S20-orion': 'pos=44.055,406.77,-38.60&look=44.378,409.74,-38.884&q=cinema&noorbitas=1&jd=2460409.26395835',
};

// A porta dos links que só "abrem o app" (barra, os dois "Começar a viagem" e, com `q=performance`,
// o modo leve): a chegada pela Terra (`abertura.ts`). Os de destino próprio não a levam.
export const ENTRADA = 'entrada=terra';

// Endereço do app: na publicação a página mora numa subpasta do site e o app é a pasta de cima.
const APP = '../';

/** O link do app com a consulta e a língua. Relativo, sem `location`: o mesmo destino que
 *  `new URL('../', location.href)` dava, e a página pode ser montada fora do navegador. */
export function linkDoApp(consulta: string | undefined, lingua: Lingua): string {
  const busca = new URLSearchParams();
  if (consulta) new URLSearchParams(consulta.replace(/^\?/, '')).forEach((v, k) => busca.set(k, v));
  busca.set('lang', lingua === 'en' ? 'en' : 'pt-BR');
  return `${APP}?${busca}`;
}
