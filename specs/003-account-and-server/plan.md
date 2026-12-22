# Plano

- **Um domínio só.** A Vercel serve o React e repassa `/api` ao contêiner do Spring Boot. Sem CORS e com cookie `SameSite=Lax`.
- **PostgreSQL para os dados, Redis para o que pode sumir.** Sessão, cache da Gupy, limites e travas ficam no Redis. Currículos, não: cache não é o lugar da única cópia.
- **Documentos em `jsonb`, não uma tabela por tipo.** O app grava primeiro no aparelho e sincroniza itens inteiros; a última gravação vale. Se dois aparelhos mudarem o mesmo item sem internet, fica a mudança enviada por último.
- **Login delegado.** Senha própria traria recuperação, vazamento e força bruta para dentro do projeto.
- **Cifragem no servidor**, além da que o Neon faz em disco: um backup vazado não mostra currículos.
- **E-mail pelo cron da Vercel.** O plano gratuito permite uma vez por dia, em qualquer minuto da hora marcada. A trava no Redis e a marca `digest_sent_at` evitam envio duplo.
- **Avisos por canal** (`NotificationChannel`): cada canal guarda até quando já avisou. Um canal novo é uma classe nova, sem mexer na rodada.
- **Web Push sem biblioteca:** o Java já traz a curva P-256, o HMAC e o AES-GCM; o código é conferido com o exemplo oficial da RFC 8291. As chaves do servidor nascem no primeiro uso e ficam cifradas no banco.
- **Compatibilidade em dois lugares** (JavaScript e Java) com a mesma tabela e os mesmos casos de teste.
