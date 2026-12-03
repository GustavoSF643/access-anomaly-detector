# ADR-001: Implementar a detecção da US-2026-059 em TypeScript, num repositório público e gratuito

## Status

Accepted

Data: 2026-12-01
Autores: Gustavo Franco.

## Context

**Declaração do Problema:**
Os critérios da US-2026-059 pedem um sistema que, a partir da trilha de download já autenticada, alerte o time de segurança em até 60 segundos quando uma conta baixa arquivo Confidencial em volume incomum ou em horário atípico. Hoje essa detecção não existe como código que rode. O que existe é o exercício em Go, e a suíte desse exercício não é o contrato da história. Este ciclo precisa de um repositório em que a prática rode. A discussão é em que linguagem esse repositório entra.

**Restrições & Requisitos:**

- A regra `volume_incomum` alerta no 51º download Confidencial da mesma conta em 15 minutos. 50 não alertam. Download Público não entra na conta.
- A regra `horario_atipico` alerta em download Confidencial fora de segunda a sexta, 08:00:00–18:00:00 inclusive, America/Sao_Paulo. 18:00:00 não alerta. 18:00:01 alerta. Sábado às 10:00:00 alerta.
- As duas regras no mesmo evento geram dois alertas. A mesma regra, para a mesma conta, não dispara de novo antes de 15 minutos. Evento inválido ou fora da tolerância de relógio é descartado, com registro, e não gera alerta.
- O alerta leva conta, regra, contagem, horário e identificadores. Não leva conteúdo nem título do arquivo.
- Consultar alerta ou mudar limite e janela exige sessão. Sem sessão, 401. Papel `colaborador` recebe 403. Só `seguranca_informacao` lê alerta de outras contas e altera regra.
- O plano deste ciclo já fixou o primeiro repositório como TypeScript, público e gratuito no GitHub Free. Uma pessoa, cerca de 4 h/semana.
- A suíte de S04 testa `IsAccessAnomaly` com limiar de 3× a média e hora inteira. Esse contrato é diferente da história. O módulo deste repositório segue os critérios.
- `POST /api/security/access-anomalies/evaluate` é um caminho escrito no exercício. Não é uma API. O caminho HTTP deste repositório fica em aberto.
- Até por volta da semana 4, só a função pura (volume e horário) e o CI. API, 401 e 403 ficam para as semanas 5–8. Deploy, rollback, carga e alerta de produção ficam fora deste ciclo.
- Volume de eventos, orçamento além do GitHub Free e licenciamento de ferramenta paga não foram informados. A decisão não depende disso.
- Premissa, marcada no plano: projeto pessoal pode não contar como “uso na empresa” na rodada certificada.

## Decision

**Declaração:**
Implementar a detecção da US-2026-059 em TypeScript, neste repositório público e gratuito. O módulo segue os critérios de S01 (51 downloads, fronteira 18:00:00 / 18:00:01 em America/Sao_Paulo), não a suíte Go de S04. Lint e formatação neste repositório são ESLint e Prettier. O teste unitário roda no CI gratuito; o plano sugere Vitest, e `node:test` cumpriria a mesma evidência. Não se copia o caminho HTTP do exercício. A API só entra no corte das semanas 5–8.

## Consequences

### Positive Consequences

- O código novo e os testes unitários da história podem entrar no mesmo repositório e, depois, no mesmo pull request. Isso é o que a pergunta 4 direta pede, e o exercício em Go não entrega com o contrato da história.
- ESLint e Prettier no CI deste repositório são o que a pergunta 3 adjacente pede. O YAML do exercício usa golangci-lint, que não se aplica a TypeScript.
- O caminho HTTP continua indefinido. Os critérios não dependem desse path, então a função pura pode existir sem fingir que a API do exercício já roda.
- Ferramentas do ciclo (GitHub Actions em runner Linux, ESLint, Prettier, Vitest ou `node:test`, Semgrep Community Edition, `npm audit`) cabem no GitHub Free, sem licença paga, segundo o plano.

### Negative Consequences

- Traduzir a história para TypeScript pode passar das 4 h/semana. O plano B do próprio plano é, até a semana 4, só a função pura e o CI. Se no dia 60 ainda não houver API, a evidência da 5 direta e da 5 adjacente fica explícita como não feita.
- O repositório precisa continuar público. No GitHub Free, branch protection de repositório privado não está no plano pessoal, e o Actions do privado consome a franquia.
- Há uma linguagem a mais ao lado do exercício em Go. O arquivo Go permanece exercício e não vira a especificação. Quem ler só a suíte de S04 encontra outro contrato (3× a média, hora inteira).
- Esta decisão não resolve sozinha o prazo de 60 segundos, a persistência do estado depois de um reinício, nem o canal de e-mail. Isso está no ADR-059 e no planejamento, não nesta escolha de linguagem.

### Security Implications

- **Autenticação:** a detecção consome a trilha de download já autenticada, como nos critérios. Consultar alerta e alterar limite ou janela exigem sessão. Pedido sem sessão recebe 401. Esta escolha de linguagem não cria a sessão. Ela entra com a API, nas semanas 5–8.
- **Criptografia em repouso:** os critérios pedem trilha e alertas criptografados em repouso. TypeScript não cumpre isso sozinho. No corte da função pura o estado ainda é uma porta em aberto, registrada no planejamento.
- **Criptografia em trânsito:** os critérios não definem o caminho do log nem o envio para `si-alertas@empresa.test`. Fica em aberto, como no ADR-059.
- **Controle de acesso:** só o papel `seguranca_informacao` lê alerta de outras contas e altera regra. Papel `colaborador` recebe 403. Também fica para o corte da API.
- **Trilha de auditoria:** os critérios pedem registro de evento descartado, de alerta enviado e de mudança de limite ou janela, com autor, valor anterior, valor novo e horário. O alerta e a auditoria não levam conteúdo nem título do arquivo. A linguagem não altera esse recorte.
- **Compliance:** a entrada não cita GDPR, SOC2 nem norma equivalente. Nada disso entra nesta decisão.
- **Risco:** o estado da janela e o alerta carregam conta e identificadores de recurso Confidencial. Mitigação já escrita nos critérios: não gravar conteúdo nem título, e não expor isso a quem não tem o papel `seguranca_informacao`.

## Alternatives Considered

### Alternativa 1: Portar o exercício em Go

**Prós:**

- O material de S04 a S09 já está em Go, incluindo a suíte, o YAML de CI e a análise de segurança.
- Evita manter duas linguagens no que o curso já produziu.

**Contras:**

- A suíte de S04 testa outro contrato: limiar de 3× a média e hora inteira, não 51 downloads nem a fronteira 18:00:00 / 18:00:01 em America/Sao_Paulo.
- O YAML do exercício usa golangci-lint. A pergunta 3 adjacente deste ciclo pede ESLint e Prettier no pipeline do repositório novo.
- `POST /api/security/access-anomalies/evaluate` e o handler que a suíte de S05 espera não são uma API que exista. Portar isso trataria o exercício como se o serviço já rodasse.
- O plano deste ciclo já fixou o primeiro repositório como TypeScript.

**Por que foi rejeitado:** portar o Go manteria o contrato do exercício, que não é o da história, e não entregaria o lint que o plano pede no repositório novo. O arquivo Go fica como exercício.

### Alternativa 2: Não criar serviço neste ciclo

**Prós:**

- Cabe com folga nas cerca de 4 h/semana. Não há tradução da história nem CI para manter.
- Evita o risco de o projeto pessoal não contar como uso na empresa.

**Contras:**

- Continua sem código que rode. A dor registrada no plano é exatamente essa: a rodada certificada derruba o que ficou só no exercício.
- Não existe pull request que pareie código novo com teste da história, nem run de CI, nem ADR desta decisão num repositório de produto.
- As perguntas 2, 4, 5 e 6 direta continuam sem evidência fora do markdown.

**Por que foi rejeitado:** sem o módulo, o CI não testa a história e as evidências deste ciclo não saem do exercício. O plano adotado já escolheu criar o repositório TypeScript.

## Notes

- O número ADR-001 é provisório. A história é a US-2026-059, mas ADR-059 já é o registro de processar a trilha em stream, em `QAx\X01.02 - Design & Decisões Arquiteturais\US-2026-059-adr.md`. Este ADR não substitui aquele, e aquele continua Proposed.
- Aceito por Gustavo Franco em 2026-12-01. Segue a escolha já escrita no plano US-2026-059, com as duas alternativas que o plano nomeia.
- O que mudaria a decisão: o repositório precisar ser privado neste ciclo, ou o tempo da história em TypeScript estourar o plano B da semana 4 (só a função pura e o CI).
- Em aberto, e não decidido aqui: versão do Node, runner de teste entre Vitest e `node:test`, caminho HTTP, persistência do estado, canal de entrega do alerta e criptografia em trânsito.
- Este arquivo ainda não está num repositório público. Enquanto isso, ele não é a evidência da pergunta 2 direta.
