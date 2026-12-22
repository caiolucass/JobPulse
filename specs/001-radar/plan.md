# 001: Plano

```
Gupy · portais · alerta LinkedIn
            │
      career-ops (checkout)  ←── kit/career-ops.mjs ──→  kit/daily-scan.mjs → desktop / ntfy
            │                          │
         cv.md, pipeline.md      mcp/server.mjs
                                       │
                       Claude (skills) ┴ app Radar de Vagas
```

- **Adaptador único** (`kit/career-ops.mjs`): chama `scan.mjs`, `prescore.mjs`, `linkedin-import.mjs`, `verify-cv-facts.mjs` como processos, com dados por stdin ou argumento.
- **MCP por stdio, escrito à mão.** São quatro métodos do protocolo; o SDK oficial traria dependências para pouco ganho.
- **Nota para avisar:** `prescore.mjs`, sem gastar tokens. A análise completa fica para quando a pessoa pede.
- **App:** página publicada no Claude. Instalada no computador, abre o servidor direto; o registro em `host:radar-vagas` é a alternativa.

## Alternativas descartadas

- *Fork do career-ops:* cada atualização viraria conflito.
- *Plugin de notificação do career-ops:* o gancho `notify` só dispara por comando manual; a rodada precisaria existir do mesmo jeito.
- *MCP não oficial do LinkedIn:* depende da sessão logada e põe a conta em risco.

## Falhas e o que a pessoa vê

| Falha | Resultado |
|---|---|
| career-ops não encontrado | mensagem com a pasta procurada e a variável a ajustar |
| portal fora do ar | rodada segue e avisa que ficou incompleta |
| sem `cv.md` ou perfil | vaga entra "sem nota", nunca como match |
| canal de aviso caiu | outro canal segue; o aviso é repetido na próxima rodada |
