# Lista de e-mails liberados gerenciável no app

> **Substituído** pelas specs 010-pedir-acesso e 022. Histórico mantido; ver `specs/README.md`.

## Problema
Liberar alguém hoje exige editar a configuração do servidor e republicar. Quem administra quer incluir e remover e-mails pelo próprio app.

## Requisitos
1. Só o dono vê e gerencia a lista. Dono é o primeiro e-mail da lista de bootstrap (`ALLOWED_EMAILS`), que continua valendo como reserva para o dono nunca ficar trancado fora. Não há papel de admin hoje; essa é a escolha registrada.
2. Em Ajustes → Acesso, o dono vê os e-mails liberados, inclui um novo pelo campo de e-mail e remove quem foi incluído pelo app.
3. E-mails do bootstrap aparecem na lista, mas não são removíveis pelo app.
4. Inclusões ficam no banco e valem no próximo login, sem republicar. Remover vale na hora, inclusive para sessões abertas.
5. Usuário comum e visitante não veem a lista nem a tela; a API recusa com erro genérico, sem detalhe interno.
6. E-mail inválido ou já liberado é recusado com mensagem clara em pt-BR.
7. Na subida, os e-mails da reserva (menos o dono) são espelhados na lista do app. Assim o dono pode enxugar a reserva para só o e-mail dele e passar a gerenciar essas pessoas pelo painel, sem ninguém perder acesso no caminho.
