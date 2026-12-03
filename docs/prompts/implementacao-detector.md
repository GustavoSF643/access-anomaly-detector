# Prompt de implementação TypeScript: detector de anomalia

## Origem

Este arquivo não gerou o código que está hoje em `src/detector.ts` e
`test/detector.test.ts`. Esses arquivos foram escritos em 2026-12-01 numa
conversa com o agente neste workspace, a partir dos critérios de S01, do
[planejamento](../planejamento.md) e da skill `testes-unitarios` do curso
(com Vitest no lugar do Jest, que é o padrão da skill). Este prompt foi
redigido depois, em 2026-12-03, para cumprir a ação do Objetivo 3 do plano
US-2026-059: versionar no repositório o prompt que gera o módulo a partir
dos critérios.

Não deriva de `X01.03 - Padrões de Código & Code Review/prompt-ia.md`.
Aquele arquivo tem quatro passes (correção e qualidade, testes,
refatoração e segurança) sobre código já existente. Nenhum deles pede a
implementação do detector. O estilo dos testes abaixo segue o prompt da
skill `testes-unitarios` (AAA, cerca de 8 a 12 casos, nomes no padrão
"should [expected behavior] when [conditions]"), adaptado a Vitest.

Rodar este prompt de novo não garante um resultado idêntico ao código
atual. Ele documenta o pedido de implementação coerente com o que o
projeto realmente tem.

## Como usar

Copie o bloco em `Prompt` e cole no agente, junto com o conteúdo de
[docs/s01-criterios-de-aceite.md](../s01-criterios-de-aceite.md). Cite este
arquivo no pull request, no campo do template
`.github/pull_request_template.md`.

## Prompt

```markdown
Você é um engenheiro TypeScript. Implemente o núcleo do detector de
anomalia da US-2026-059 a partir dos critérios de aceite de S01
(docs/s01-criterios-de-aceite.md), que seguem anexos. Não reescreva o
texto dos critérios.

Entregue dois arquivos prontos para o repositório:

- `src/detector.ts`: a regra
- `test/detector.test.ts`: a suíte Vitest

## Recorte

- Função pura de decisão, exposta por uma fábrica (`createDetector`).
- Estado por conta só em memória. Não persiste depois de um reinício.
- Relógio injetado (`createDetector({ now: () => new Date() })`), para os
  testes controlarem data e hora. A regra de horário usa
  America/Sao_Paulo.
- Avalie cada evento na entrada, em stream, como o ADR-059 descreve
  (o ADR permanece Proposed; não o aceite neste passo).
- Não crie API HTTP, não envie e-mail, não escolha provedor de alerta,
  não faça deploy nem teste de carga. O detector devolve a decisão
  (`alerts` e, se couber, `rejection`).
- O alerta leva conta, regra, contagem quando for volume, horário e
  identificadores do recurso. Não leva conteúdo nem título do arquivo.

## Regras de negócio

1. `volume_incomum`: o 51º download Confidencial da mesma conta em 15
   minutos alerta. 50 não alertam. Download classificado como Público
   não entra na contagem. Interno e Restrito também ficam de fora desta
   regra neste recorte (só Confidencial conta).
2. `horario_atipico`: download Confidencial fora de segunda a sexta,
   08:00:00–18:00:00 inclusive, em America/Sao_Paulo, alerta. 18:00:00
   não alerta. 18:00:01 alerta. Sábado às 10:00:00 alerta.
3. A mesma regra, para a mesma conta, não dispara de novo antes de 15
   minutos contados do alerta anterior (critério 5). A supressão vale
   por regra, não por conta: um alerta de volume não impede o de
   horário no mesmo intervalo, e o contrário também.
4. Validação: o evento só entra na detecção se tiver conta corporativa
   não vazia, horário em ISO-8601 com fuso, classificação no conjunto
   Confidencial, Restrito, Interno ou Público, e ação igual a
   download. Horário mais de 5 minutos à frente do relógio injetado, ou
   com mais de 24 horas de atraso, é descartado. Evento inválido gera
   registro de rejeição e não gera alerta de anomalia.

## Conflito do critério 4 com a supressão em stream

O Then do critério 4 pede dois alertas no 51º download às
23:10:00-03:00. O exemplo de dados é DOC-TEST-001 a DOC-TEST-051
baixados entre 22:56:00 e 23:10:00.

Em stream, o critério 2 já dispara `horario_atipico` no primeiro
download (22:56:00). O critério 5 suprime a mesma regra até 23:11:00
inclusive. Por isso o 51º às 23:10 só deve alertar `volume_incomum`.

Siga os critérios 2 e 5 e o ADR-059 em stream. Não altere o texto de
S01. O teste das duas regras no mesmo acesso deve refletir esse
comportamento: `horario_atipico` no primeiro evento da janela e só
`volume_incomum` no 51º.

## Testes

Use Vitest, não Jest (Jest é o padrão da skill `testes-unitarios`;
este projeto sobrescreve). Padrão AAA. Nomes no formato
"should [expected behavior] when [conditions]". Cerca de 8 a 12
testes, cobrindo no mínimo:

- volume: 50 Confidencial não alertam; o 51º alerta; 51 Público não
  alertam volume
- horário: 18:00:00 de uma terça não alerta; 18:00:01 alerta; sábado
  às 10:00:00 alerta
- padrão: 10 Confidencial às 10:30:00 de uma quarta não alertam; 200
  Público em 15 minutos no horário comercial não alertam
- as duas regras no mesmo acesso, com o comportamento de stream e
  supressão descrito acima
- supressão de 15 minutos da mesma regra, e um alerta de outra regra
  da mesma conta no mesmo intervalo
- conta vazia: rejeição, sem alerta de anomalia

Os testes não devem achar conteúdo de arquivo no alerta. Injete o
relógio. Não dependa da hora atual da máquina.

## Fora deste pedido

Autenticação, autorização (401/403), persistência, canal de
e-mail, Semgrep, `npm audit`, pipeline e pull request.
```
