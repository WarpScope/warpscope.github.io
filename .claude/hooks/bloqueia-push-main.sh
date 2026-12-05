#!/bin/sh
''':'
# Este arquivo é Python. No Mac a primeira linha bastava; no Windows o harness abre
# hook .sh como "bash arquivo", e em 18/11/2026 o texto abaixo foi lido como shell:
# os exemplos entre crases rodaram git push de verdade. Estas linhas valem nos dois
# sistemas: o shell entrega o arquivo ao Python e nunca passa daqui.
# PYTHONUTF8: no Windows o Python leria o JSON em cp1252, e um acento no comando
# derrubava a leitura (a trava deixava passar sem julgar).
export PYTHONUTF8=1
command -v python3 >/dev/null 2>&1 && exec python3 "$0" "$@"
command -v python >/dev/null 2>&1 && exec python "$0" "$@"
echo "BLOQUEADO: a trava precisa do Python (python3 ou python) e não achou." >&2
exit 2
'''
"""PreToolUse hook (Bash e PowerShell) do Claude Code.

`git push` sem perguntar ao dono só quando o DESTINO no remoto é explícito e
não é a `main`: `git push [-u] <remoto> <origem>[:<destino>]` — por exemplo
`git push origin main:backup`, `git push -u origin poeira-gaia` ou
`git push origin HEAD:poeira-gaia`. Push na `main` PUBLICA o site (o
deploy.yml roda a cada push nela); push forçado ou apagando ramo é
irreversível; `git push` sem refspec, `HEAD` sem destino, `--all`, `--tags`,
`--mirror` e opções parecidas não deixam julgar o destino, então não passam.
Revisto em 25/09/2026 a pedido do dono, para o trabalho em ramos.

Entrada: JSON no stdin ({tool_name, tool_input:{command}}).
Saída: exit 0 deixa passar; exit 2 bloqueia e mostra o motivo (stderr) ao agente.
"""
import json
import re
import shlex
import sys

PERMITIDO = (
    "Permitido sem perguntar: 'git push origin main:backup' e "
    "'git push [-u] origin <ramo>' (ou 'HEAD:<ramo>') para qualquer ramo que "
    "não seja main; e 'git push origin --delete <ramo>' para ramo que não "
    "seja main nem backup. Push na main publica o site; peça ao dono."
)
FORCA = {"-f", "--force", "--delete", "-d", "--force-if-includes"}
# opções que não mudam o destino; qualquer outra (--all, --tags, --mirror,
# -o, --repo…) não deixa julgar e barra
OPCOES_INOFENSIVAS = {"-u", "--set-upstream", "-q", "--quiet", "-v", "--verbose"}
NOME_DE_REF = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._/-]*$")
# `2>&1`, `>arq`, `2>/dev/null`, `&>arq` — e o operador solto (`> arq`)
REDIRECAO_COLADA = re.compile(r"^(\d*>&\d+|\d*>>?\S+|\d*<\S+|&>>?\S+)$")
REDIRECAO_SOLTA = re.compile(r"^(\d*>>?|\d*<|&>>?)$")
# palavras do shell que vêm antes de um comando (`then git push …`)
PALAVRAS_DO_SHELL = {"if", "then", "else", "elif", "do", "while", "until", "!"}
EXECUTORES = {
    "sh", "bash", "zsh", "dash", "eval", "exec", "env", "command",
    "xargs", "sudo", "nohup", "timeout", "time", "nice", "script",
    # os do PowerShell (a ferramenta principal no Windows)
    "&", ".", "cmd", "powershell", "pwsh", "iex", "invoke-expression", "start", "start-process",
}


def nome_de(token):
    """`/usr/bin/git`, `git.exe`, `Git` -> `git` (Windows e Mac não distinguem caixa)."""
    return token.replace("\\", "/").rsplit("/", 1)[-1].lower().removesuffix(".exe")


def bloquear(motivo):
    print(f"BLOQUEADO pelo hook bloqueia-push-main: {motivo}", file=sys.stderr)
    print(PERMITIDO, file=sys.stderr)
    sys.exit(2)


def segmentos(comando):
    # cada comando encadeado vira um segmento: `a && b; c | d & e`. Separador entre
    # aspas é texto (a mensagem de um commit), não corta o comando. Aspa que não
    # fecha = não dá para confiar na leitura: corta em todo separador, como antes.
    partes, atual, aspa, i = [], [], None, 0
    while i < len(comando):
        c = comando[i]
        if c == "\\" and aspa != "'" and i + 1 < len(comando):
            atual.append(comando[i:i + 2])
            i += 2
            continue
        if aspa:
            if c == aspa:
                aspa = None
        elif c in "'\"":
            aspa = c
        elif comando.startswith(("&&", "||"), i):
            partes.append("".join(atual))
            atual = []
            i += 2
            continue
        elif c in ";|\n" or (
            c == "&" and comando[i - 1:i] != ">" and comando[i + 1:i + 2] != ">"
        ):
            partes.append("".join(atual))
            atual = []
            i += 1
            continue
        atual.append(c)
        i += 1
    partes.append("".join(atual))
    if aspa:
        partes = re.split(r"\n|;|&&|\|\||\||&", comando)
    return [s.strip() for s in partes if s.strip()]


def tokens_de(segmento):
    try:
        return shlex.split(segmento)
    except ValueError:
        return segmento.split()


def sem_embrulho(tokens):
    """`(git push …)`, `$(git push …)`, `then git push …`, `VAR=x git push …` ->
    começa em `git`: o que vem antes do comando não muda o que ele faz."""
    aberto = False
    while tokens:
        t = tokens[0].lstrip("$({`")
        aberto = aberto or t != tokens[0]
        if t and t not in PALAVRAS_DO_SHELL and not re.match(r"^[A-Za-z_]\w*=", t):
            tokens = [t] + tokens[1:]
            break
        tokens = tokens[1:]
    if aberto and tokens:
        # o grupo que abriu no começo fecha no fim: `main)` é a main
        tokens = tokens[:-1] + [t for t in [tokens[-1].rstrip(")}`")] if t]
    return tokens


def sem_redirecoes(args):
    """Tira `2>&1`, `> arquivo` etc.: não são remoto nem refspec."""
    saida = []
    pular = False
    for a in args:
        if pular:
            pular = False
            continue
        if REDIRECAO_SOLTA.match(a):
            pular = True  # o próximo token é o arquivo
            continue
        if REDIRECAO_COLADA.match(a):
            continue
        saida.append(a)
    return saida


def destino_de(refspec):
    """Ramo que o push escreve no remoto, ou None quando não dá para saber."""
    if ":" in refspec:
        origem, destino = refspec.split(":", 1)
        if not origem or not destino:
            return None  # `:ramo` apaga no remoto; `ramo:` não é refspec
        return destino
    if refspec == "HEAD":
        return None  # ramo atual: pode ser a main
    return refspec


def main():
    try:
        dados = json.load(sys.stdin)
    except Exception:
        return 0
    if dados.get("tool_name") not in {"Bash", "PowerShell"}:
        return 0
    comando = dados.get("tool_input", {}).get("command", "") or ""
    if not re.search(r"\bgit\b", comando) or "push" not in comando:
        return 0

    for seg in segmentos(comando):
        tokens = sem_embrulho(tokens_de(seg))
        if not tokens:
            continue
        # `git [opções globais] push ...` — o segmento tem de COMEÇAR por git e o
        # subcomando tem de ser push (um `git commit -m "... push ..."` não é)
        i = tokens.index("push") if nome_de(tokens[0]) == "git" and "push" in tokens else None
        if i is not None:
            args = sem_redirecoes(tokens[i + 1:])
            # APAGAR RAMO NO REMOTO (pedido do dono, 22/11/2026, para a faxina de
            # ramos já consumidos): `git push <remoto> --delete <ramo>…` passa
            # quando a única opção é o --delete e nenhum ramo é a main nem o backup.
            if any(a in {"--delete", "-d"} for a in args):
                opcoes = [a for a in args if a.startswith("-")]
                ramos = [a for a in args if not a.startswith("-")][1:]
                if (
                    ramos
                    and all(o in {"--delete", "-d"} for o in opcoes)
                    and all(NOME_DE_REF.match(r) and r not in {"main", "backup"} and not r.endswith("/main") for r in ramos)
                ):
                    continue
                bloquear(f"apagar ramo no remoto só com --delete sozinho e nunca a main nem o backup -> '{seg}'")
            if any(a in FORCA or a.startswith("--force-with-lease") for a in args):
                bloquear(f"push forçado ou apagando ramo -> '{seg}'")
            if any(a.startswith("+") for a in args):
                bloquear(f"refspec com '+' força o push -> '{seg}'")
            opcoes = [a for a in args if a.startswith("-")]
            if any(o not in OPCOES_INOFENSIVAS for o in opcoes):
                bloquear(f"opção de push que não deixa julgar o destino -> '{seg}'")
            alvos = [a for a in args if not a.startswith("-")]
            # sem remoto e refspec explícitos = ramo atual para o upstream, que pode ser a main
            if len(alvos) != 2:
                bloquear(f"push sem remoto e refspec explícitos -> '{seg}'")
            destino = destino_de(alvos[1])
            if destino is None or not NOME_DE_REF.match(destino):
                bloquear(f"destino do push não dá para julgar -> '{seg}'")
            if destino == "main" or destino.endswith("/main"):
                bloquear(f"push na main publica o site -> '{seg}'")
        elif nome_de(tokens[0]) in EXECUTORES and re.search(
            r"\bgit\s+(-\S+\s+(\S+\s+)?)*push\b", seg
        ):
            # push escondido num executor de shell (sh -c "git push ..."):
            # o hook não consegue julgar o destino, então não passa. Texto de
            # commit ou echo que só CITA um push não entra aqui.
            bloquear(f"push dentro de subshell, não dá para julgar o destino -> '{seg}'")
    return 0


if __name__ == "__main__":
    sys.exit(main())
