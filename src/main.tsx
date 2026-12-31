import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { PlacaDeFalha, Protecao } from './components/Protecao'
import { assinarIdioma, idiomaAtual, iniciarIdioma, t } from './lib/idioma'

// COLETOR DE ERROS PARA O JUIZ (revisão independente v2, 27/09): 'error'
// e 'unhandledrejection' empurram {mensagem, origem} em
// `window.__errosNaoTratados` (array, no máximo 50) — sem UI, sem porta
// de URL. `scripts/visual/poeira-shaders.mjs` lê isto depois da prova ao
// vivo, para o juiz notar o que travou por baixo do véu de falha.
type ErroNaoTratado = { mensagem: string; origem: string }
const errosNaoTratados: ErroNaoTratado[] = []
const janelaComErros = window as unknown as { __errosNaoTratados: ErroNaoTratado[] }
janelaComErros.__errosNaoTratados = errosNaoTratados
const registrarErroNaoTratado = (mensagem: string, origem: string) => {
  errosNaoTratados.push({ mensagem, origem })
  if (errosNaoTratados.length > 50) errosNaoTratados.shift()
}
window.addEventListener('error', (e) => registrarErroNaoTratado(e.message, 'error'))
window.addEventListener('unhandledrejection', (e) =>
  registrarErroNaoTratado(String(e.reason), 'unhandledrejection'),
)

// A LÍNGUA SE RESOLVE AQUI, UMA VEZ (item 130). É o único ponto do
// projeto que olha o storage e a porta de captura `?lang=`: fora do
// navegador — a suíte, os scripts de dado — ninguém chama isto e a casa
// fica em pt-BR, byte a byte como sempre foi.
iniciarIdioma(window.location.search)
// …e O QUE O `index.html` CARIMBA ESTÁTICO acompanha, porque ele não tem
// como saber a língua antes do JS subir: o título da aba, a
// `<meta name="description">` e o `lang` do `<html>` (o leitor de tela
// escolhe a voz por ele). O HTML fica em pt-BR, que é o padrão da casa e
// o que o buscador lê sem executar JS; aqui os três seguem a língua viva
// — uma `<meta>` por idioma no HTML não resolveria nada, porque o
// buscador lê a primeira e o visitante não lê nenhuma.
const descricao = document.querySelector<HTMLMetaElement>('meta[name="description"]')
const titular = () => {
  document.title = t('app.titulo')
  document.documentElement.lang = idiomaAtual()
  if (descricao) descricao.content = t('app.descricao')
}
titular()
assinarIdioma(titular)

// SEM `<StrictMode>`, e é DECISÃO — não esquecimento (a auditoria de
// 2026-08-12 pediu que ficasse escrito). O StrictMode monta cada efeito
// duas vezes em dev, e o efeito de boot do App constrói o `Director`,
// cujo construtor cria o contexto WebGL SINCRONAMENTE. Duas montagens
// seriam dois contextos, o segundo despejando o primeiro no teto de
// ~8–16 do navegador, mais um `init()` de ~3 s de CPU rodando em
// paralelo com o `dispose()` do outro. Em produção nada disso muda.
// O preço: nenhum efeito do HUD é exercitado em montagem dupla — quem
// cobre esse flanco é o Fast Refresh do dia a dia (que cai na mesma
// janela init×dispose, e é por isso que o `init` checa `disposed`
// depois de cada estágio) e os quatro juízes de navegador.
//
// O erro que a `Protecao` segura não chega ao 'error' da janela: ele entra
// aqui no coletor e no console, para uma placa ou um painel que sumiu nunca
// passar em silêncio.
createRoot(document.getElementById('root')!, {
  onCaughtError: (erro, { componentStack }) => {
    registrarErroNaoTratado(String(erro), 'interface')
    console.error(erro, componentStack)
  },
}).render(
  <Protecao placa={(erro) => <PlacaDeFalha erro={erro} />}>
    <App />
  </Protecao>,
)
