# Validação

| Requisito | Evidência |
|---|---|
| 1–2. Seção nova, três caminhos, chave recolhida | Teste `meu assistente: três caminhos pelo efeito, chave recolhida e validação guiada` (offline.spec): padrão grátis marcado, campo de chave ausente até escolher o avançado |
| 2. Copiar/colar sem chave | Mesmo teste salva o caminho do meio e ele continua marcado após recarregar; fluxo na vaga coberto por `Muse sem chave: nada é exigido…` |
| 3. Sem jargão exposto | Mesmo teste confere que a seção não contém IA/agente/RAG/LLM/.env/JSON/cache/API/modelo |
| 4. Validação guiada com saída | Mesmo teste: endereço errado explica o https e aponta “Só o JobPulse”; sem chave, testar explica onde colar e a saída grátis |
| 5. Passo opcional sem travar | `primeiros passos guiam quem está começando`: guia mostra o passo opcional, conta só os 2 obrigatórios e some com eles prontos |
| 6. Fundo igual | Suíte de tela inteira (app, offline, linkedin, motion, acessibilidade) e `npm test` do kit verdes; fontes e chave salvas no mesmo formato |
| 7. Acessibilidade | accessibility.spec verde nos 5 tamanhos/temas, incluindo teclado e 320 px |
