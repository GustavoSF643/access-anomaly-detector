# US-2026-059 — Critérios de aceite

**Descrição:** Como time de segurança da informação, quero implementar detecção de anomalias de acesso a dados sensíveis (volume incomum de downloads, horário atípico) com alerta automático, para que vazamentos internos sejam identificados rapidamente.

**Prioridade:** Crítica

## Critérios Funcionais (Given-When-Then)

### Critério 1: Volume de downloads acima do limite gera alerta

```gherkin
Given que a regra "volume_incomum" está ativa com limite de 50 downloads em 15 minutos
And os recursos DOC-TEST-001 a DOC-TEST-051 estão classificados como "Confidencial"
And o relógio está em dia útil, entre 08:00:00 e 18:00:00, America/Sao_Paulo
When a conta ana.qa@empresa.test conclui o 51º download desses recursos dentro da janela
Then o sistema envia um alerta da regra "volume_incomum" para si-alertas@empresa.test em até 60 segundos
And o alerta contém a conta, a regra, a contagem 51, o horário do 51º download e os identificadores DOC-TEST-001 a DOC-TEST-051
And o alerta não contém o conteúdo dos arquivos
```

**Exemplos de dados:**

- Entrada: 51 downloads de DOC-TEST-001 a DOC-TEST-051 entre 10:00:00 e 10:14:59.
- Borda: 50 downloads na mesma janela não geram alerta; o 51º gera.
- Borda: 51 downloads classificados como "Público" não geram alerta de volume.

### Critério 2: Download em horário atípico gera alerta

```gherkin
Given que a regra "horario_atipico" está ativa
And o horário permitido é de segunda a sexta, das 08:00:00 às 18:00:00 inclusive, America/Sao_Paulo
When a conta ana.qa@empresa.test baixa o recurso DOC-TEST-001, classificado como "Confidencial", às 18:00:01 de uma terça-feira
Then o sistema envia um alerta da regra "horario_atipico" para si-alertas@empresa.test em até 60 segundos
And o alerta contém a conta, a regra, o identificador DOC-TEST-001 e o horário 18:00:01-03:00
And o alerta não contém o conteúdo do arquivo
```

**Exemplos de dados:**

- Entrada: 1 download de DOC-TEST-001 às 18:00:01 de uma terça-feira.
- Borda: o mesmo download às 18:00:00 não gera alerta de horário.
- Borda: 1 download de DOC-TEST-001 às 10:00:00 de um sábado gera alerta de horário.

### Critério 3: Acesso dentro do padrão não gera alerta

```gherkin
Given que as regras "volume_incomum" e "horario_atipico" estão ativas
When a conta ana.qa@empresa.test baixa DOC-TEST-001 a DOC-TEST-010, classificados como "Confidencial", às 10:30:00 de uma quarta-feira
Then si-alertas@empresa.test não recebe alerta nos 60 segundos seguintes
```

**Exemplos de dados:**

- Entrada: 10 downloads "Confidencial" às 10:30:00, quarta-feira, America/Sao_Paulo.
- Borda: 200 downloads classificados como "Público" em 15 minutos, no mesmo horário, também não geram alerta.

### Critério 4: Volume e horário no mesmo acesso geram dois alertas

```gherkin
Given que as regras "volume_incomum" e "horario_atipico" estão ativas
When a conta ana.qa@empresa.test conclui o 51º download "Confidencial" às 23:10:00 de uma terça-feira, dentro de uma janela de 15 minutos
Then si-alertas@empresa.test recebe dois alertas em até 60 segundos
And um alerta é da regra "volume_incomum" com contagem 51
And o outro é da regra "horario_atipico" com horário 23:10:00-03:00
And nenhum dos dois contém o conteúdo dos arquivos
```

**Exemplos de dados:**

- Entrada: DOC-TEST-001 a DOC-TEST-051 baixados entre 22:56:00 e 23:10:00.
- Borda: 1 download "Confidencial" às 23:10:00 gera só o alerta de horário.
- Borda: 51 downloads "Confidencial" às 10:15:00 de uma terça-feira geram só o alerta de volume.

### Critério 5: A mesma regra não dispara de novo em 15 minutos

```gherkin
Given que si-alertas@empresa.test já recebeu um alerta "volume_incomum" da conta ana.qa@empresa.test às 10:15:00
When a mesma conta conclui outro 51º download "Confidencial" às 10:20:00
Then o sistema não envia um segundo alerta "volume_incomum" dessa conta até 10:30:00
And se a conta voltar a ultrapassar 50 downloads a partir de 10:30:01, o sistema envia um novo alerta "volume_incomum" em até 60 segundos
```

**Exemplos de dados:**

- Entrada: primeiro alerta às 10:15:00; nova violação às 10:20:00 não gera segundo alerta.
- Borda: nova violação às 10:29:59 não gera alerta; nova violação às 10:30:01 gera.
- Borda: um alerta "horario_atipico" da mesma conta, no mesmo intervalo, continua sendo enviado, porque a supressão vale por regra.

## Critérios de Segurança

- Validação de entrada? Sim
- Autenticação necessária? Sim
- Autorização relevante? Sim
- Dados sensíveis? Sim
- Auditoria necessária? Sim

**Validação de entrada.** Cada evento de download só entra na detecção se tiver conta corporativa não vazia, horário em ISO-8601 com fuso, classificação no conjunto Confidencial, Restrito, Interno ou Público, e ação igual a download. Horário mais de 5 minutos à frente do relógio do sistema, ou com mais de 24 horas de atraso, é descartado e não gera alerta. Evento inválido gera registro de rejeição e não gera alerta de anomalia.

**Autenticação.** A detecção consome a trilha de downloads já autenticada. A consulta de alertas e a alteração dos limites exigem sessão autenticada. Pedido sem sessão recebe 401.

**Autorização.** O papel seguranca_informacao lê alertas e altera o limite de 50 downloads e a janela 08:00:00–18:00:00. O papel colaborador não lê alertas de outras contas e não altera regras. Esse pedido recebe 403.

**Dados sensíveis.** O alerta leva conta, regra, contagem, horário e identificador do recurso. Não leva conteúdo do arquivo, título do documento nem dados além da conta corporativa. A trilha e os alertas ficam criptografados em repouso, e o canal si-alertas@empresa.test é restrito ao time de segurança da informação.

**Auditoria.** O sistema registra cada evento descartado na validação, cada alerta enviado com regra, conta, horário e resultado da entrega, e cada mudança de limite ou de janela de horário com autor, valor anterior, valor novo e horário da mudança.

## Notas para QA

- **Cenário crítico:** ana.qa@empresa.test baixa DOC-TEST-001 a DOC-TEST-051, classificados como Confidencial, e o 51º download ocorre às 23:10:00 de uma terça-feira. Em até 60 segundos, si-alertas@empresa.test recebe um alerta volume_incomum com contagem 51 e um alerta horario_atipico com horário 23:10:00-03:00. Os dois trazem a conta e os identificadores, e nenhum traz o conteúdo dos arquivos.
- **Outros cenários importantes:** 50 downloads Confidencial em horário comercial não alertam; o 51º alerta só volume. Um download Confidencial às 18:00:00 não alerta horário; o mesmo às 18:00:01 alerta. Download no sábado alerta horário. Downloads Público não entram na contagem. Repetir a mesma regra antes de 15 minutos não gera segundo alerta. colaborador que consulta o alerta recebe 403.
- **Dependências e pré-requisitos:** trilha de download com conta, ação, horário com fuso e classificação do recurso; relógio do ambiente em America/Sao_Paulo; canal si-alertas@empresa.test entregando em staging. Os limites de 50 downloads em 15 minutos e a janela de segunda a sexta, 08:00:00–18:00:00, são os valores sob teste e precisam de confirmação do time de segurança da informação.
- **Ambiente:** staging, com eventos e arquivos sintéticos. Sem produção e sem documentos reais.
- **Dados e credenciais:** ana.qa@empresa.test com papel colaborador; soc.qa@empresa.test com papel seguranca_informacao; DOC-TEST-001 a DOC-TEST-051 classificados como Confidencial, com conteúdo "arquivo de teste"; ao menos 10 recursos classificados como Público; caixa si-alertas@empresa.test.
