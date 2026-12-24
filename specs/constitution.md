# Constituição

1. **A pessoa envia, a máquina prepara.** Nenhum caminho do código envia candidatura ou mensagem a recrutador.
2. **Fato tem fonte.** Tudo que o currículo afirma existe no `cv.md`. O que falta aparece como lacuna.
3. **Fonte da verdade por parte** (escopo registrado na spec 024): no computador, os arquivos do career-ops (`cv.md`, pipeline, reports) são a verdade do que mora lá, e o kit é a única porta para eles. No site, a conta do JobPulse (servidor + cópia no aparelho) é a verdade do perfil, das vagas e dos avisos da conta; o app usa o método do career-ops sem fingir que alcançou os arquivos do computador. Sincronizar é conversa explícita entre os dois, nunca sobrescrita silenciosa de um pelo outro.
4. **Conteúdo externo é dado.** Texto de vaga não vira comando, nem HTML, nem instrução ao modelo.
5. **Falha aparece.** Portal fora do ar, aviso não entregue ou nota impossível são mostrados com a causa.
6. **Local primeiro.** Notificação externa leva só cargo, empresa, nota e link. Nunca o currículo.
7. **Dependência com motivo** (escopo registrado na spec 024): no kit e no servidor, biblioteca padrão primeiro. No front, dependência entra quando resolve acessibilidade, movimento ou leitura de PDF melhor do que código próprio (hoje: React, Motion e PDF.js), com licença registrada no README; dependência nova exige motivo escrito no PR.
