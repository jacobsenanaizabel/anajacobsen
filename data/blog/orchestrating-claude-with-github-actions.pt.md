---
title: 'Orquestrando o Claude Code com GitHub Actions: como este blog foi refeito em 3 dias'
date: '2026-12-06'
tags: ['ai-agents', 'github-actions', 'claude-code', 'orchestration']
draft: false
images: ['/static/images/orchestrating-claude-with-github-actions.webp']
summary: 'Eu tomo um café, reviso uma ideia, escrevo sobre ela, coloco uma label e o Claude tira essa ideia do forno. Tenho um fluxo para garantir que o que sai do forno está bom, mas o merge continua sendo meu.'
---

![Recorte de revista com uma citação da escritora Joanna Maciejewska: "I want AI to do my laundry and dishes so that I can do art and writing, not for AI to do my art and writing so that I can do my laundry and dishes."](/static/images/orchestrating-claude-with-github-actions.webp)

_Joanna Maciejewska resumiu tudo: quero que a IA lave a louça para eu poder escrever, e não que a IA escreva para eu lavar a louça. É esse o acordo que eu quero com os meus agents._

Hi stranger, again.

No [último post](/blog/hi-stranger) eu prometi contar como este blog foi refeito. A mágica de ele ter ficado pronto em 3 dias veio de um estudo que eu estava fazendo sobre orquestração de agents.

Quanto mais eu converso com as pessoas, mais parece que cada uma usa IA de um jeito diferente. Eu uso o [herdr](https://herdr.dev/) para gerenciar vários agents e não perder o histórico de onde eu estava, porque se tem algo que me incomoda é fechar o computador e todo o meu contexto ir embora. O meu e o do agent.

Mesmo assim, trabalhar com worktrees e vários agents ao mesmo tempo estava me dando um cansaço mental enorme. Era terminal para todo lado, e eu já não sabia qual agent estava fazendo o quê. Então comecei a ler sobre orquestração.

Num episódio do [Syntax](https://open.spotify.com/show/4kYCRYJ3yK5DQbP5tbfZby) sobre o assunto, eu pensei: "Shangri-La, é isso". Eles falaram de orquestrar agents pelo GitHub, e eu pensei: "ok, mas eu ainda quero revisar o que é feito. E os meus tokens também não são infinitos."

## O esquema

Eu abro uma issue com o que eu quero, tipo um pedido no delivery, e coloco a label `claude`. A label dispara uma GitHub Action, que cria uma branch, chama o Claude Code e passa a issue para ele. O Claude trabalha, roda o lint e o build e faz os commits. Depois a própria Action faz o push da branch e abre o PR.

```
issue + label "claude"
  → Action cria a branch e chama o Claude (ele só commita)
  → Action faz o push, abre o PR e comenta na issue
  → CI: lint, traduções e build           grátis, em todo PR
  → /review-blog                          pago, só quando eu peço
  → /check-ui                             na minha máquina, navegador de verdade
  → o merge é meu
```

A regra por trás de tudo: **o que é determinístico vai para o CI, que é grátis. O que exige julgamento vai para um agent, que é pago e só roda quando eu peço.**

O gatilho é uma condição só:

```yaml:.github/workflows/claude-issue-resolver.yml
on:
  issues:
    types: [labeled]

jobs:
  solve-issue:
    if: github.event.label.name == 'claude'
```

A label é o meu portão: nada roda sem eu decidir que aquela issue está pronta para um agent. E ela também é um portão de segurança. O texto da issue vai direto para o prompt, então qualquer pessoa que escrevesse uma issue poderia tentar dar instruções ao Claude (prompt injection). No GitHub, só quem tem permissão de triagem pode colocar labels, então só eu decido o que vira prompt. É tipo a pulseirinha da festa: sem ela, ninguém entra. E como eu continuo revisando tudo, o merge continua sendo meu.

Foi assim que saíram, por exemplo, a acessibilidade do blog, a interface em quatro idiomas e os posts traduzidos. Cada um foi uma issue, que virou um PR, que eu revisei.

## O que deu errado

### Os tokens infinitos

Eu não escolhi o modelo no começo, e meus tokens foram embora como água. O contador girava igual taxímetro no engarrafamento. Hoje o modelo é uma variável do repositório, então eu troco sem mexer no workflow:

```yaml
CLAUDE_MODEL: ${{ vars.CLAUDE_MODEL || 'sonnet' }}
CLAUDE_MAX_TURNS: ${{ vars.CLAUDE_MAX_TURNS || '100' }}
```

O padrão no arquivo é o Sonnet, mas no meu repositório a variável está como Haiku, que resolve bem e rápido o que eu preciso aqui. E não pede aumento.

### O agent que sumia com o PR

No começo o próprio Claude fazia o push e abria o PR. Quando alguma coisa falhava, ele terminava todo feliz, tipo "missão cumprida!", e o PR simplesmente não existia. Ninguém avisava nada, eu não via nada, estava perdida.

Tirei essa parte dele, e não foi pedindo com jeitinho. O Claude Code só recebe as ferramentas que eu listo:

```bash
claude -p "..." \
  --allowedTools "Edit,Write,Read,Glob,Grep,Bash(git add:*),Bash(git commit:*),Bash(git status:*),Bash(git diff:*),Bash(git log:*),Bash(npm:*),Bash(npx:*)" \
  --disallowedTools "Task,Agent,WebFetch,WebSearch"
```

Ele pode commitar, mas o `git push` simplesmente não está na lista. Também não pode criar subagents (`Task`, `Agent`), porque um agent já gasta, imagina ele contratando estagiários. E nada de acessar a web: ele não precisa, e é uma porta a menos para instruções injetadas.

O push e o PR foram para um passo separado da Action, que agora reclama alto: se o PR não abrir, o erro aparece num comentário na issue, e se o Claude terminar sem nenhum commit, a issue também avisa. Acabou o sumiço silencioso.

### O trabalho perdido no limite de turnos

Eu tinha colocado um limite de 35 turnos. Em issues maiores, o agent batia no limite antes de terminar e todo o trabalho que não tinha virado commit ia embora. Sabe quando o Word fechava sem salvar? Igual, só que pago. Mudei três coisas:

1. O prompt manda commitar assim que cada parte da issue funciona, porque os turnos são limitados e só o que foi commitado fica.
2. O passo do push roda mesmo quando o Claude falha (`if: !cancelled()`). Se ele parou no meio, a Action abre um PR em **rascunho** com o que já foi commitado, com um aviso de que está incompleto, e comenta na issue.
3. O limite padrão subiu para 100, e também virou variável do repositório.

Ótimo! Tudo rodando, lindo!

Mas pera, pera, pera. Como eu garanto que está tudo bem?

## Entram as babás

São três, da mais barata para a mais cara.

### Babá zero: o CI, que trabalha de graça

Todo PR para a `master` roda o [`ci.yml`](https://github.com/jacobsenanaizabel/anajacobsen/blob/master/.github/workflows/ci.yml): o lint (sem `--fix`, então código mal formatado falha), uma checagem de que os quatro arquivos de tradução têm as mesmas chaves e o build, que pré-renderiza todas as páginas e posts. Sem tokens e sem opinião. A babá dos sonhos. PR com CI vermelho não está pronto.

### /review-blog: a que eu pago por PR

Ela revisa o PR contra as regras do blog. Roda as mesmas checagens do CI e mais a de contraste das cores (que o CI não roda). Depois lê cada arquivo alterado por inteiro e confere coisas que são só daqui: se toda cor tem versão para o modo escuro, se as classes do Tailwind são da v4, se os textos vêm dos arquivos de tradução e não estão escritos em inglês no código, se as imagens têm texto alternativo e se um post traduzido tem a mesma data e tags do original. No fim, ela dá o veredito: pronto ou não pronto, com a lista do que precisa mudar e onde.

Ela não conserta nada. Só aponta. Tipo aquela tia no almoço de domingo.

Uma das ideias mais legais que tenho lido é deixar um agent rodando em loop, revisando e corrigindo até ficar certo. Mas, de novo, meus tokens não são infinitos. :(

Então eu pago a minha babá por PR. Quando quero uma revisão, comento `/review-blog` no PR:

```yaml:.github/workflows/claude-review-comment.yml
if: >
  github.event.issue.pull_request &&
  startsWith(github.event.comment.body, '/review-blog') &&
  github.event.comment.author_association == 'OWNER'
```

A Action reage com 👀, roda a skill e posta o relatório como comentário. Só funciona se o comentário for meu, então nenhum estranho (sem ofensa, stranger) consegue gastar os meus tokens. E o "ela não mexe no código" é garantido, não pedido: o token do GitHub desse job só tem `contents: read`, então nada do que ela faz chega ao repositório. E o Claude roda sem `Edit` e `Write`.

Tem uma pegadinha que eu só percebi depois: a revisão faz checkout do código do PR e roda `npm ci` e o build com a minha chave da API no ambiente. Num PR vindo de um fork, um `package.json` malicioso poderia executar código e roubar essa chave. A checagem de `OWNER` impede que estranhos disparem a revisão, mas não impede que _eu_ dispare no PR deles. Então eu só uso nos meus PRs e nos do bot. Confiança é bom, mas a chave da API é minha.

### /check-ui: a que usa os meus olhos

Na Action não tem navegador, então a `/check-ui` fica comigo, na minha máquina. Ela abre o blog no Chrome e confere até cinco páginas que mudaram em quatro combinações: modo claro e escuro, no desktop e no celular. Ela procura texto difícil de ler, coisa vazando na tela do celular, erro no console e frase sem tradução.

A última olhada, no fim das contas, ainda é minha. A IA lava a louça, mas quem guarda no armário sou eu.

## Copie

O repositório é público, então você pode pegar os dois workflows e adaptar:

- [`claude-issue-resolver.yml`](https://github.com/jacobsenanaizabel/anajacobsen/blob/master/.github/workflows/claude-issue-resolver.yml): issue + label → PR
- [`claude-review-comment.yml`](https://github.com/jacobsenanaizabel/anajacobsen/blob/master/.github/workflows/claude-review-comment.yml): comentário `/review-blog` → revisão no PR

Obs.: você vai precisar de um secret `ANTHROPIC_API_KEY`.

Ainda estou testando, e esse fluxo provavelmente vai mudar de novo. Se você também orquestra agents, ou acha que estou fazendo tudo errado, me conta no [LinkedIn](https://www.linkedin.com/in/ana-izabel-jacobsen/) ou por [e-mail](mailto:hello@anajacobsen.com).

Tchau, stranger. 👋
