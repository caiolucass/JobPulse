# 025 — Deduplicação entre fontes

A mesma vaga vinda de fontes diferentes tem link diferente e entrava duas vezes
(caso real: CI&T via Himalayas e via Lever no e-mail de 25/12/2026).

- A busca reconhece a duplicada por empresa e cargo normalizados (`JobIdentity`),
  ignorando código da vaga entre colchetes e número solto no título.
- Duplicada conta como "já estava" no funil, sem sumir da contagem.
- Só junta entre fontes diferentes (ou contra vaga já guardada): aberturas iguais
  da mesma fonte continuam separadas, e vagas diferentes da mesma empresa também.
