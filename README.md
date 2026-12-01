# access-anomaly-detector

Projeto TypeScript da US-2026-059 (detecção de volume incomum e de horário atípico em download Confidencial).

`src/detector.ts` tem a função pura de volume e horário, com estado em memória. Não é API e não envia e-mail. `npm test` local em 2026-12-01 às 14:30 (horário de Brasília), Vitest 5.1.2, Node v26.13.0: 12 passed / 12. O Then do critério 4 pede os dois alertas no 51º às 23:10:00-03:00, mas com o exemplo 22:56–23:10 o critério 2 dispara `horario_atipico` no primeiro download e o critério 5 suprime até 23:11; a regra segue os critérios 2 e 5 e o ADR-059 em stream. O teste foi ajustado para isso nesse `npm test`. O texto de S01 não foi alterado. Isso ainda não é um run do GitHub Actions. O ponto de partida é o [planejamento](docs/planejamento.md): o que o projeto é, a stack e a arquitetura básica. O contrato que o código terá de cumprir está em [docs/s01-criterios-de-aceite.md](docs/s01-criterios-de-aceite.md), cópia idêntica dos critérios de S01. A escolha de linguagem está no [ADR-001](docs/adr/ADR-001-escolha-typescript.md), Accepted, autor Gustavo Franco.

Nada deste diretório foi enviado ao GitHub.