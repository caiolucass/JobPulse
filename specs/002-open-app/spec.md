# 002: App instalável, acessível e com qualquer IA

**Problema.** O app só existia dentro do Claude, só usava o Claude, tinha telas longas no celular e nunca passou por revisão de segurança.

## Requisitos

**R7. Outras IAs.** Dado um serviço no formato da OpenAI (Muse, OpenRouter, OpenAI, Ollama), quando informo endereço, modelo e chave, então análise, currículo e candidatura usam essa IA. Dada uma falha, então a mensagem diz se foi a chave, o modelo, o saldo, o limite ou a rede. Sem IA configurada, ou se ela falhar, então o app faz a análise, o currículo e a candidatura por regras, sem inventar fato, e avisa.

**R8. Instalar.** Dado um celular ou computador, quando instalo pelo navegador, então o app abre em janela própria e funciona sem internet, menos a IA.

**R9. Acessibilidade.** Dado teclado ou leitor de tela, então toda ação é alcançável, o foco é visível e as mudanças são anunciadas. Meta: WCAG 2.2 AA, sem violação no axe, de 320 px a telas grandes, nos dois temas.

**R10. Segurança.** Dado texto hostil em vaga, PDF, cópia ou resposta da IA, então nada é executado. Dada a chave da IA, então ela não aparece em erro, cópia, banco nem repositório.

**R11. Controle dos dados.** Dada qualquer vaga, então posso apagá-la com tudo que é dela. Dados os meus dados, então posso baixar e importar uma cópia.

## Fora de escopo

Sincronizar a versão instalável entre aparelhos. Guardar chave na nuvem.
