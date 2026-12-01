# Planejamento do projeto

**Projeto:** `access-anomaly-detector`  
**Data:** 2026-12-01  
**Autor do pedido:** Gustavo Franco  
**Status:** rascunho de planejamento. Ainda não há workflow, git nem commit. `src/detector.ts` implementa a função pura em 2026-12-01: validação, janela de 15 minutos só com Confidencial, `horario_atipico` em America/Sao_Paulo (segunda a sexta, 08:00:00–18:00:00 inclusive), supressão de 15 minutos por regra, estado em memória. Não envia e-mail e não é API. `npm test` local às 14:30 (horário de Brasília), Vitest 5.1.2, Node v26.13.0: 12 passed / 12. O Then do critério 4 pede os dois alertas no 51º download às 23:10:00-03:00. Com o exemplo de dados 22:56–23:10, o critério 2 dispara `horario_atipico` no primeiro download (22:56:00) e o critério 5 suprime a mesma regra até 23:11:00 inclusive, então o 51º às 23:10 só alerta `volume_incomum`. A regra permanece como está (critérios 2 e 5, e o ADR-059 em stream). O teste das duas regras no mesmo acesso foi ajustado para esse comportamento em 2026-12-01 às 14:30 (horário de Brasília). O texto dos critérios em docs/s01-criterios-de-aceite.md não foi alterado. Isso não é run de GitHub Actions, nem pull request, nem evidência da 4 ou da 6 direta. Nada foi enviado ao GitHub. Os critérios de S01 já estão copiados em [docs/s01-criterios-de-aceite.md](s01-criterios-de-aceite.md), byte a byte iguais ao arquivo do curso (SHA-256 929E2ED0052EB07EB1651739186034B7226D3E384ED5FB8768D578BEF8F7F5D5, 7738 bytes). O contrato não foi reescrito.

Este arquivo é o ponto de partida. Critérios, ADRs, revisão, testes, pipeline e segurança entram depois, documentados aqui no próprio projeto, na ordem das skills do curso (S01 a S09). Deploy e teste de carga ficam fora deste ciclo, como o plano US-2026-059 já define.

## 1. O que o projeto é

Um detector de anomalia de download de arquivo classificado como Confidencial. Ele lê eventos de uma trilha de acesso já autenticada e decide, na hora, se a conta gerou alerta.

Duas regras, as dos critérios da US-2026-059:

1. **`volume_incomum`:** o 51º download Confidencial da mesma conta em 15 minutos alerta. 50 não alertam. Download classificado como Público não entra na conta.
2. **`horario_atipico`:** download Confidencial fora de segunda a sexta, 08:00:00–18:00:00 inclusive, em America/Sao_Paulo, alerta. 18:00:00 não alerta. 18:00:01 alerta. Sábado às 10:00:00 alerta.

As duas regras podem disparar no mesmo evento, gerando dois alertas. A mesma regra, para a mesma conta, não dispara de novo antes de 15 minutos contados do alerta anterior. Evento inválido ou fora da tolerância de relógio é descartado, registrado, e não gera alerta. O alerta leva conta, regra, contagem, horário e identificadores do recurso. Não leva conteúdo nem título do arquivo.

É um projeto pessoal e básico, feito para praticar o processo do curso e gerar evidência no repositório. Não é um serviço em produção. Ambiente previsto nos critérios: staging, com eventos e arquivos sintéticos.

## 2. O que ele precisa atender depois

O planejamento não reescreve esses documentos. O código e os testes é que têm de cumpri-los.

| Documento | Onde está hoje | Papel neste projeto |
|---|---|---|
| Critérios de aceite US-2026-059 | [docs/s01-criterios-de-aceite.md](s01-criterios-de-aceite.md), cópia idêntica de `QAx\X01.01 - Requisitos & Critérios de Aceite\US-2026-059-criterios-de-aceite.md` | Contrato funcional (critérios 1 a 5) e de segurança (validação, 401/403, o que o alerta não pode carregar, auditoria). |
| ADR-059, processar em stream | `QAx\X01.02 - Design & Decisões Arquiteturais\US-2026-059-adr.md` | Decisão de processar cada evento na entrada, sem job periódico. **Status no arquivo: Proposed.** Não foi aceito. Não substitui o ADR da escolha TypeScript que o plano deste ciclo pede. |
| Plano US-2026-059 | `QAx\X01.10 - Plano de Ação & Melhoria Contínua\US-2026-059-plano-de-acao.md` | Ordem e limite de escopo do ciclo 01/12/2026–01/03/2027. Não é especificação da regra. |

O ADR da escolha TypeScript está em [`docs/adr/ADR-001-escolha-typescript.md`](adr/ADR-001-escolha-typescript.md), escrito em 2026-12-01 pela skill `adr`, a partir dos critérios de S01 e da discussão que está no plano. Alternativas só as duas do plano: portar o exercício em Go, ou não criar serviço neste ciclo. **Status: Accepted.** Autores: Gustavo Franco. Aceito por Gustavo Franco em 2026-12-01. O número ADR-001 é provisório para não colidir com o ADR-059.

## 3. Stack proposta

A stack abaixo é a do plano, não uma decisão nova. Fica registrada aqui para o ADR e o `package.json` não divergirem depois.

| Camada | Escolha | Por quê, segundo o que já está escrito |
|---|---|---|
| Linguagem | TypeScript, em repositório GitHub público e gratuito | É a escolha do ciclo. O ADR-001 está Accepted, autor Gustavo Franco. |
| Runtime | Node.js | Precisa de um número de versão fixado no projeto quando o `package.json` existir. Não está definido neste rascunho. |
| Teste unitário | Vitest | Sugestão do plano, pela cobertura no mesmo comando. Você já tinha fechado Vitest, não Jest (Jest é o padrão da skill de testes unitários; o projeto sobrescreve). |
| Lint e formatação | ESLint e Prettier | O plano pede os dois no CI, sem `continue-on-error`. |
| CI | GitHub Actions, runner Linux padrão | Semanas 1–2: lint, teste e cobertura. Semanas 4–6: Semgrep Community Edition (regras comunitárias, sem login) e `npm audit` só em severidade high. |
| API HTTP | Em aberto | O plano proíbe copiar `POST /api/security/access-anomalies/evaluate` do exercício. O caminho e o framework só entram nas semanas 5–8. |
| Persistência | Em aberto neste corte | O núcleo começa com estado em memória, suficiente para a função pura. O ADR-059 já avisa que a janela de 15 minutos e a supressão precisam sobreviver a um reinício. Isso não está resolvido. |
| Envio do alerta | Porta, sem provedor escolhido | Os critérios falam em e-mail para `si-alertas@empresa.test` em até 60 segundos. Neste corte o detector devolve a decisão. O canal de entrega não está escolhido e não será um serviço de produção neste ciclo. |

Fora deste ciclo, e portanto fora desta stack: deploy, rollback, teste de carga e alerta de produção.

## 4. Arquitetura básica

Desenho em camadas, do mais estável para o que o plano deixa para depois. Só a primeira fatia existe como intenção; nada disso está codificado.

```mermaid
flowchart LR
  E[Evento de download da trilha] --> V[Validação]
  V -->|inválido ou fora do relógio| R[Rejeição auditada, sem alerta]
  V -->|válido| D[Detector em stream]
  D --> S[(Estado por conta)]
  D --> A{Alertas}
  A -->|volume_incomum e/ou horario_atipico| P[Porta de alerta]
  A -->|nenhum| N[Sem alerta]
  D --> U[Auditoria mínima]
```

**Núcleo, o que o plano chama de função pura até por volta da semana 4**

- Entrada: um evento com conta, ação, horário em ISO-8601 com fuso, classificação do recurso e identificador do recurso. Sem conteúdo de arquivo.
- Validação, como nos critérios: conta não vazia; classificação em Confidencial, Restrito, Interno ou Público; ação igual a download; horário não mais de 5 minutos à frente do relógio nem mais de 24 horas atrasado. Inválido vira rejeição, não alerta.
- Relógio injetado. A regra de horário usa America/Sao_Paulo. A fronteira 18:00:00 / 18:00:01 e o sábado dependem disso.
- Estado por conta: downloads Confidencial ainda dentro dos 15 minutos, e o horário do último alerta de cada regra. Isso atende o critério 5 (supressão por regra, não por conta).
- Saída: zero, um ou dois alertas, mais o registro de auditoria. O alerta nunca inclui conteúdo nem título.

**O que fica como porta, sem implementação agora**

- Origem da trilha (como o evento chega).
- Persistência do estado, por causa da consequência negativa do ADR-059 sobre reinício.
- Canal que entrega o alerta em até 60 segundos.
- HTTP, sessão, papéis `seguranca_informacao` e `colaborador` (401 e 403), e mudança de limite com auditoria de autor e valor anterior. Isso é o corte das semanas 5–8 do plano.
- Criptografia em repouso, que os critérios pedem. Em trânsito, o ADR-059 deixa em aberto.

Avaliar em stream, e não em job, é a decisão do ADR-059. Ele continua Proposed. Se você não aceitar esse ADR, esta arquitetura muda antes do código.

## 5. Recorte deste ciclo, para não crescer demais

| Quando, no plano | O que o projeto pode ter | O que ainda não é |
|---|---|---|
| Agora | Planejamento, critérios, ADR-001 Accepted e testes locais vermelhos | Implementação da regra, CI, evidência no GitHub. O ADR aceito localmente ainda não é a evidência da 2 direta. O `npm test` local não é o link de run da 6 direta. |
| Semana 1 | ADR da escolha TypeScript, testes da história ainda vermelhos, workflow que rode o teste | Implementação da regra |
| Semanas 2–6 | A regra, até um pull request juntar código novo e teste verde | API |
| Semanas 4–6 | Semgrep CE, `npm audit`, número de cobertura | Regra Pro da Semgrep, dashboard pago de cobertura |
| Semanas 5–8 | Suíte de API do fluxo principal, 401, 403, ensaio de conteúdo plantado no corpo e no log | Copiar o path HTTP do exercício |
| Semanas 6–8 | Branch protection e um pull request que o teste falho impede de entrar | Prometer isso se o repositório deixar de ser público |
| Fora | — | Deploy, rollback, carga, alerta de produção |

Nada neste arquivo conta como evidência no Oculus. Não há run, pull request nem cobertura para anexar.

## 6. Ordem em que o processo entra no projeto

1. Este planejamento, que você revisa.
2. Critérios de S01 copiados para o projeto em 2026-12-01, sem reescrever o contrato, e ligados a este planejamento. A skill `criterios-de-aceite` não rodou de novo. Ainda não há git, então isto ainda não está versionado.
3. Skill `adr` seguida em 2026-12-01: [`docs/adr/ADR-001-escolha-typescript.md`](adr/ADR-001-escolha-typescript.md), Accepted, autor Gustavo Franco. O ADR-059 permanece o registro da decisão stream versus job; não se mistura os dois.
4. Skill `testes-unitarios` seguida em 2026-12-01, com Vitest no lugar do Jest (padrão da skill). 12 testes AAA no contrato de S01 (volume 50/51/Público, horário 18:00:00 / 18:00:01 / sábado, padrão, as duas regras, supressão, conta vazia). A função sob teste ainda não implementa a regra. `npm test` local: 12 failed. Ainda não está no GitHub.
5. Implementação da regra, revisão de código com o checklist de S03, e daí pipeline, integração/API e segurança (A1), cada um no seu tempo do plano.

Runbook de deploy e teste de carga não entram.