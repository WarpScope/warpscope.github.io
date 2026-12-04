// Ponte do OpenCode para a pasta .claude/: os subagentes de .claude/agents e as
// travas PreToolUse de .claude/settings.json valem aqui também, sem cópia.
import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const MODELOS = {
  haiku: 'claude-haiku-5-5',
  sonnet: 'claude-sonnet-5-5',
  opus: 'claude-opus-5-5',
  fable: 'claude-fable-5-2',
}
const ACOES = {
  Read: ['read'],
  Grep: ['grep'],
  Glob: ['glob'],
  Bash: ['shell'],
  PowerShell: ['shell'],
  Edit: ['edit'],
  Write: ['edit'],
  MultiEdit: ['edit'],
  WebFetch: ['webfetch'],
  WebSearch: ['websearch'],
}
const NO_WINDOWS = process.platform === 'win32'
// nome da ferramenta do Claude Code que os scripts das travas esperam
const FERRAMENTA = { shell: NO_WINDOWS ? 'PowerShell' : 'Bash', edit: 'Edit' }

function modelo(nome) {
  if (!nome || nome === 'inherit') return undefined
  const id = MODELOS[nome] ?? nome
  return id.includes('/') ? { providerID: id.split('/')[0], id: id.split('/')[1] } : { providerID: 'anthropic', id }
}

function lerAgente(arquivo) {
  const texto = readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n')
  const m = texto.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!m) return undefined
  const campos = Object.fromEntries(
    m[1].split('\n').map((l) => l.match(/^(\w+):\s*(.*)$/)).filter(Boolean).map((l) => [l[1], l[2].trim()]),
  )
  if (!campos.name || !campos.description) return undefined
  return { ...campos, corpo: m[2].trim() }
}

function permissoes(tools) {
  if (!tools) return []
  const acoes = new Set(tools.split(',').flatMap((t) => ACOES[t.trim()] ?? []))
  return [
    { action: '*', resource: '*', effect: 'deny' },
    ...[...acoes].map((action) => ({ action, resource: '*', effect: 'allow' })),
  ]
}

function rodarTrava(script, entrada, pasta) {
  return new Promise((resolve) => {
    // os scripts de .claude/hooks são Python que se passa por shell (ver o cabeçalho deles)
    const filho = spawn(NO_WINDOWS ? 'python' : 'python3', [script], {
      cwd: pasta,
      windowsHide: true,
      env: { ...process.env, PYTHONUTF8: '1', CLAUDE_PROJECT_DIR: pasta },
    })
    let erro = ''
    filho.stderr.on('data', (d) => (erro += d))
    filho.on('error', (e) => resolve({ codigo: 2, erro: `BLOQUEADO: a trava ${script} não rodou (${e.message})` }))
    filho.on('close', (codigo) => resolve({ codigo, erro }))
    filho.stdin.end(JSON.stringify(entrada))
  })
}

export default {
  id: 'ponte-claude',
  async setup(ctx) {
    const pasta = ctx.location.directory
    const claude = join(pasta, '.claude')
    const settings = existsSync(join(claude, 'settings.json'))
      ? JSON.parse(readFileSync(join(claude, 'settings.json'), 'utf8'))
      : {}

    const dirAgentes = join(claude, 'agents')
    const agentes = existsSync(dirAgentes)
      ? readdirSync(dirAgentes).filter((f) => f.endsWith('.md')).map((f) => lerAgente(join(dirAgentes, f))).filter(Boolean)
      : []
    const modeloPadrao = modelo(settings.env?.CLAUDE_CODE_SUBAGENT_MODEL)

    await ctx.agent.transform((editor) => {
      if (modeloPadrao) editor.update('general', (a) => void (a.model = modeloPadrao))
      for (const ag of agentes) {
        editor.update(ag.name.toLowerCase(), (a) => {
          a.name = ag.name
          a.description = ag.description
          a.mode = 'subagent'
          a.system = ag.corpo
          a.permissions = [...a.permissions, ...permissoes(ag.tools), { action: 'subagent', resource: '*', effect: 'deny' }]
          const m = modelo(ag.model) ?? modeloPadrao
          if (m) a.model = m
          if (ag.maxTurns) a.steps = Number(ag.maxTurns)
        })
      }
    })

    const travas = (settings.hooks?.PreToolUse ?? []).flatMap((grupo) =>
      grupo.hooks.map((h) => ({
        casa: new RegExp(`^(?:${grupo.matcher})$`),
        script: h.command.replaceAll('"$CLAUDE_PROJECT_DIR"', pasta).replaceAll('$CLAUDE_PROJECT_DIR', pasta).replaceAll('"', ''),
      })),
    )

    await ctx.permission.hook('evaluate', async (evento) => {
      const ferramenta = FERRAMENTA[evento.action]
      if (!ferramenta) return
      for (const recurso of evento.resources) {
        const tool_input = evento.action === 'shell' ? { command: recurso } : { file_path: recurso }
        for (const trava of travas.filter((t) => t.casa.test(ferramenta))) {
          const { codigo, erro } = await rodarTrava(trava.script, { tool_name: ferramenta, tool_input }, pasta)
          if (codigo === 2) {
            evento.effect = 'deny'
            evento.message = erro.trim()
            return
          }
        }
      }
    })
  },
}
