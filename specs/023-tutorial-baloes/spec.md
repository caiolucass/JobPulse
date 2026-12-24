# Tutorial de primeiro acesso e balões

- Cidade e preferências, como cargos e tecnologias, viram balões com Enter, sem vírgula obrigatória; o gravado continua texto separado por vírgula e cidade continua um balão só.
- No primeiro acesso de cada usuário, um tutorial interativo simples aparece uma vez por conta, com Próximo/Voltar, Pular (vai para Vagas) e ação final "Incluir meu currículo" (vai para Currículo), em desktop e mobile. Passos têm link para a tela de verdade; progresso é visível e anunciado; foco abre no título e volta ao título da tela ao fechar (spec 024).
- O tutorial pode ser revisto em Guia rápido; revendo, fechar fica no Guia. Nunca envia candidatura.
- Fechar grava só `tutorialVisto`, com update parcial do documento de perfil — nunca o perfil inteiro, para não passar por cima de edição de outro aparelho. Conta antiga, sem documento de perfil: o update não tem o que atualizar, então cria-se documento só com `tutorialVisto: true`, sem inventar o resto do perfil; se o perfil já tinha conteúdo e a gravação falhar, fecha agora e tenta de novo no próximo acesso.
- Balões: inclusão e remoção são anunciadas (`role=status`), Backspace com o campo vazio não apaga balão e a dica da cidade é uma só, dizendo onde a cidade é usada (spec 024).
