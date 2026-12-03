# Template: Checklist de Code Review

## Estrutura Básica

Use este checklist para orientar sua revisão de código. Adapte os itens para refletir os padrões e prioridades da sua equipe.

---

## Metadados de Revisão

**Nome PR/Branch:** [Link ou Nome]  
**Autor:** [Nome do Desenvolvedor]  
**Revisor(es):** [Nome(s) do(s) Revisor(es)]  
**Data:** [AAAA-MM-DD]  
**Prioridade:** [Crítica / Alta / Média / Baixa]  
**Tech Stack:** [Linguagem(ns) e frameworks nesta mudança]

---

## Verificações Automatizadas (Pré-Revisão)

- [ ] Código passa linter/formatter (ESLint, Black, Prettier, etc.)
- [ ] Testes unitários escritos e passando
- [ ] Nenhum secret/credencial óbvio (chaves de API, senhas)
- [ ] Cobertura de código ≥ [seu target de equipe, ex: 80%]
- [ ] Pipeline CI/CD passou (se aplicável)

---

## Estilo & Legibilidade

- [ ] Nomes de variável, função e classe são claros e descritivos
- [ ] Código segue convenções de nomenclatura da equipe
- [ ] Comentários explicam POR QUÊ, não O QUÊ (código já mostra o que faz)
- [ ] Funções são focadas (Princípio de Responsabilidade Única)
- [ ] Nenhum código morto, variáveis não usadas, ou código comentado
- [ ] Comprimento máximo de linha razoável (ex: 100-120 caracteres)
- [ ] Indentação consistente (espaços vs tabs, configurado em padrões de equipe)

---

## Manutenibilidade & Arquitetura

- [ ] Nenhum código duplicado (princípio DRY); candidatos para utility compartilhado extraído
- [ ] Complexidade razoável (complexidade ciclomática < 10 por função)
- [ ] Dependências adequadamente injetadas (não criando singletons globais)
- [ ] Código segue padrões arquiteturais estabelecidos de equipe/codebase
- [ ] Interfaces e métodos públicos bem-definidos
- [ ] Tratamento de erro apropriado (try-catch não muito amplo)
- [ ] Números/strings mágicos extraídos para constantes nomeadas ou config

---

## Testabilidade

- [ ] Estrutura de código permite testes unitários
- [ ] Dependências externas (BD, API, file system) mockadas ou stub em testes
- [ ] Casos de teste cobrem caminho feliz e casos de erro
- [ ] Nenhum dado de teste hardcoded (usar fixtures/factories)
- [ ] Testes são isolados (nenhuma interdependência entre testes)
- [ ] Nomes de testes descrevem claramente o que é testado

---

## Segurança

- [ ] Entrada de usuário validada (prevenção SQL injection, XSS, command injection)
- [ ] Nenhum secret hardcoded (chaves de API, senhas de banco de dados)
- [ ] Verificações de autenticação presentes (usuário logged in?)
- [ ] Verificações de autorização presentes (usuário tem permissão?)
- [ ] Dados sensíveis criptografados em trânsito (HTTPS, TLS)
- [ ] Dados sensíveis criptografados em repouso (se aplicável)
- [ ] Mensagens de erro não vazam informações sensíveis
- [ ] Dependências verificadas para vulnerabilidades conhecidas (snyk, dependabot)

---

## Performance

- [ ] Nenhum gargalo de performance óbvio (loops aninhados, N+1 queries)
- [ ] Queries de banco de dados otimizadas (índices existem, sem full table scans)
- [ ] Caching usado apropriadamente (não over-cached)
- [ ] Operações batch usadas ao invés de pattern loop + query
- [ ] Estruturas de dados grandes tratadas eficientemente (streaming vs load-all)
- [ ] Respostas de API paginadas se retornando grandes datasets

---

## Documentação & Manutenibilidade

- [ ] Type hints/annotations presentes (TypeScript, Python, Java generics)
- [ ] Algoritmos complexos documentados (pseudocode ou comentários)
- [ ] APIs públicas documentadas (docstrings, JSDoc)
- [ ] README ou contributing guide atualizado (se adicionando feature nova)
- [ ] Passos de migração documentados (se mudanças de banco de dados)
- [ ] Opções de configuração documentadas

---

## Tratamento de Erro & Casos Extremos

- [ ] Verificações de Null/undefined/empty (onde aplicável)
- [ ] Condições de limite tratadas (lista vazia, max int, etc.)
- [ ] Modos de falha pensados (E se chamada de API falha? Banco de dados abaixo?)
- [ ] Mensagens de erro apropriadas fornecidas (acionáveis, não cryptic)
- [ ] Logging suficiente para debug (nenhum spam de log, detalhe suficiente)
- [ ] Rate limiting ou circuit breakers (se chamando APIs externas)

---

## Qualidade de Teste

- [ ] Testes passam consistentemente (nenhum teste flaky)
- [ ] Mocking usado apropriadamente (mock apenas dependências externas)
- [ ] Assertions significativas (teste deveria falhar se código quebra)
- [ ] Convenção de nomenclatura de testes seguida (ex: `test_get_user_returns_user_when_id_exists`)

---

## Níveis de Severidade de Code Review

**Crítica:** Quebra funcionalidade, vulnerabilidade de segurança, ou risco de integridade de dados
- Exemplos: SQL injection, credenciais hardcoded, verificação de auth faltando
- **Ação:** Rejeitar PR; solicitar correções antes de merge

**Alta:** Problema significativo de manutenibilidade, performance ou testabilidade
- Exemplos: Código duplicado, N+1 query, nome de variável unclear
- **Ação:** Solicitar mudanças; permitir re-revisão

**Média:** Problema menor; limpeza recomendada
- Exemplos: Linha em branco extra, desvio de estilo, comentário faltando
- **Ação:** Sugerir correção; pode ser aprovado com follow-up

**Baixa:** Nit-pick; nice-to-have
- Exemplos: Preferir snake_case, reordenar imports
- **Ação:** Comentar para aprendizado; não bloquear merge

---

## Assinatura Final

**Resumo do Revisor:**
[Breve resumo de conclusões de revisão: aprovado, aprovado com mudanças menores, mudanças solicitadas, ou rejeitado]

**Problemas Encontrados:**
- [ ] 0 problemas (Aprovado)
- [ ] 1-2 problemas Baixo/Médio (Aprovado com sugestões)
- [ ] 1+ problema Alto (Mudanças solicitadas)
- [ ] Problema Crítico (Rejeitado)

**Aprovado Por:** [Nome do Revisor]  
**Data:** [AAAA-MM-DD]  
**Itens de Follow-Up:** [Quaisquer tarefas para pós-merge?]

---

## Notas para Sua Equipe

1. **Customize este checklist:** Remova itens que não se aplicam; adicione itens específicos para seu tech stack
2. **Priorize:** Você não consegue checar cada item cada vez. Foco em itens Alto/Crítico primeiro
3. **Automatize onde possível:** Linters, formatadores, e scanners de segurança tratam muitos itens
4. **Eduque, não culpe:** Use revisões como momentos de ensino
5. **Revisões atempadas:** Revise PRs dentro de 24 horas; feedback decai além disso
