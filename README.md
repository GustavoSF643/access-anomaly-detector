# access-anomaly-detector

Projeto TypeScript da US-2026-059 (detecção de volume incomum e de horário atípico em download Confidencial).

## O que existe

src/detector.ts tem a função pura de volume e horário, com estado em memória. Não é API e não envia e-mail. Os testes estão em est/detector.test.ts (Vitest, 12 testes no contrato de S01).

- O ponto de partida é o [planejamento](docs/planejamento.md): o que o projeto é, a stack e a arquitetura básica.
- O contrato está em [docs/s01-criterios-de-aceite.md](docs/s01-criterios-de-aceite.md), cópia idêntica dos critérios de S01.
- A escolha de linguagem está no [ADR-001](docs/adr/ADR-001-escolha-typescript.md), Accepted, autor Gustavo Franco.
- O prompt de implementação TypeScript está em [docs/prompts/implementacao-detector.md](docs/prompts/implementacao-detector.md). O código atual não foi gerado a partir desse arquivo; a origem está documentada lá.
- O checklist de S03 está em [docs/checklists/code-review-s03.md](docs/checklists/code-review-s03.md), cópia fiel do template do curso.
- O [template de pull request](.github/pull_request_template.md) cita o prompt e o checklist.

## Como rodar

Requer Node.js 20 ou mais novo. O CI usa Node 24.

`sh
npm ci
npm run typecheck      # tsc --noEmit
npm run lint           # ESLint
npm run format:check   # Prettier
npm test               # Vitest
npm run test:coverage  # Vitest com cobertura v8
`

## CI

.github/workflows/ci.yml roda no GitHub Actions em push e em pull request para main: typecheck, ESLint, Prettier, testes e cobertura, sem continue-on-error. Semgrep CE e
pm audit entram nas semanas 4–6 do plano. Não há deploy.

O primeiro run do GitHub Actions, [47112099607](https://github.com/GustavoSF643/access-anomaly-detector/actions/runs/47112099607), concluiu com sucesso em 2026-12-03 às 10:05 (horário de Brasília), no commit 6ae8f39 da main, disparado por um push. Ainda não há pull request.

## Estado em 2026-12-03

Execução local às 10:02 (horário de Brasília), Node v26.13.0: typecheck, ESLint e Prettier sem erro; 12 passed / 12. Cobertura local de src/detector.ts: 87,87% statements, 83,01% branches, 91,66% funções, 89,06% linhas. O run do Actions acima é o da main no mesmo dia; a cobertura percentual desta seção é só a medição local.

## Critério 4 e supressão

O Then do critério 4 pede os dois alertas no 51º download às 23:10:00-03:00. Com o exemplo 22:56–23:10, o critério 2 dispara horario_atipico no primeiro download e o critério 5 suprime a mesma regra até 23:11. A regra segue os critérios 2 e 5 e o ADR-059 em stream, e o teste reflete isso. O texto de S01 não foi alterado.
