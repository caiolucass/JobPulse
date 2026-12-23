# Meu assistente (opcional), sem jargão

## Problema

Em Ajustes, a seção "Inteligência artificial" abre com um seletor de serviços,
endereço, chave e modelo. Quem só quer procurar emprego — do dev à pessoa
comum — não sabe se precisa daquilo, quanto custa, nem o que acontece se
errar. O caminho mais simples (usar o assistente que a pessoa já tem,
copiando e colando) nem aparece ali: só dentro de cada vaga.

## Requisitos

1. A seção em Ajustes se chama **"Meu assistente (opcional)"** e abre dizendo,
   pelo efeito, que conectar é opcional: sem conectar nada, o JobPulse já
   compara a vaga com o currículo, mostra o que falta e prepara os textos,
   de graça.
2. Três caminhos, nesta ordem, escolhidos por rádio com título e efeito:
   - **Só o JobPulse — grátis** (padrão): nada sai do aparelho, sem conta
     nem chave.
   - **Usar o assistente que já tenho — sem chave**: Muse, Claude, ChatGPT
     ou outro que a pessoa já usa; em cada vaga, copiar o pedido pronto,
     colar lá e trazer a resposta (fluxo que já existe). Nada para
     configurar em Ajustes.
   - **Conectar com uma chave — avançado**: recolhido por padrão; só abre
     quando a pessoa escolhe esse caminho (ou já tinha uma conexão salva).
     Dentro dele ficam os serviços e campos que já existiam, com nomes pelo
     efeito ("Qual assistente?", "Sua chave", "Qual versão usar").
3. Textos em pt-BR simples, pelo efeito. Nos textos que a pessoa vê nesse
   fluxo não entram siglas nem termos internos (nada de "IA", "agente",
   "RAG", "LLM", ".env", "JSON", "cache", "API", "modelo"). Nome de produto
   (Muse, Claude, ChatGPT, OpenRouter, Ollama) pode aparecer: é o nome que
   a pessoa conhece.
4. Validação guiada: salvar ou testar com algo faltando ou errado diz o que
   falta, onde arrumar e a saída simples ("enquanto isso, o JobPulse
   continua fazendo tudo de graça" / voltar para "Só o JobPulse"). Erro
   nunca vaza detalhe interno do serviço.
5. "Primeiros passos" ganha um passo **opcional** do assistente, que não
   trava o guia: com currículo e vaga prontos, o guia some mesmo sem a
   pessoa mexer no assistente. Escolher qualquer caminho (inclusive "só o
   JobPulse") marca o passo como pronto.
6. Nada muda no comportamento de fundo: mesmas fontes salvas, mesma chave
   só no aparelho, mesma queda para a versão do próprio app quando o
   assistente falha, e nenhuma candidatura é enviada pelo app.
7. Acessibilidade como o resto: rádio nativo com rótulo, alvo de 44 px,
   foco visível, contraste AA nos dois temas, 320 px sem rolagem lateral.
