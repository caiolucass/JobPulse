# 001: Validação (22/12/2026)

Feita por quem implementou. Rode `/sdd-validate` para um olhar independente.

| Req. | Resultado | Evidência |
|---|---|---|
| R1 Gupy, LinkedIn, sem repetir | passou | `npm test`: `R1 ...` e integração contra career-ops 2.0.0 |
| R1 Portais pela rede | passou | varredura real concluída no Windows, pelo app |
| R1 Indeed no app | parcial | formato lido de respostas reais; a chamada de dentro do app foi testada simulada |
| R2 Análise | parcial | fluxo do app testado com resposta simulada do modelo; skill não percorrida |
| R3 Currículo e fatos | passou | integração: currículo com número inventado volta `reprovado` |
| R4 Avisos únicos e nova tentativa | passou | `R4 ...` em `test/radar.test.mjs` |
| R4 Aviso visível no sistema | não verificado | depende da máquina: `node kit/daily-scan.mjs testar-aviso` |
| R5 Parada antes do envio | não verificado | garantida por instrução na skill e por não existir código de envio; falta percorrer um formulário real |
| R6 App | passou | sincronização real no Windows, com o app instalado |
