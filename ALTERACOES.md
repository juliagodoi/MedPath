# MedPath — melhorias por partes

## Parte 1 — navegação e nomes (feita)
- Menu de 7 para **5 abas**: Início, Semestres, Residência, Questões, Agenda.
- **Agenda** = Calendário + Revisões (sub-abas). **Desempenho** virou sub-aba do Início (Resumo · Desempenho · Configurações).
- Contador vermelho na aba Agenda com as revisões de hoje/atrasadas.
- Corrigido: o botão "Revisões" dentro de cada conteúdo agora abre a lista de revisões (antes caía no calendário).
- Links antigos (#revisoes, #desempenho) continuam funcionando.
- Nomes padronizados: Disciplina · Conteúdo · Tema de residência (acabou "Biblioteca", "Assunto", "Matéria do semestre", "Associação ao guia").
- Visual: botões ✎/✕ maiores e separados, etiquetas de semestre com contraste melhor, indicador de sincronização não cobre mais os botões do topo, menu inferior do celular sem rolagem lateral.

## Parte 2 — tela "Hoje" e confirmações (feita)
- **Início** agora abre em **Hoje** (Hoje · Resumo · Desempenho · Configurações).
- Hoje reúne: revisões vencidas/de hoje (com "Marcar como feita" e "+ Questões"), tarefas do dia, os 3 próximos conteúdos a estudar (ordenados por relevância na residência, com botão **Estudei hoje**) e conteúdos a reforçar.
- **Avisos rápidos** com as datas: ao registrar estudo ("Revisões em 17/12, 23/12, 15/01"), ao concluir uma revisão ("Próxima: 22/12") e ao lançar questões ("Próxima revisão: 17/12").
- Novo arquivo: `hoje.js` (já incluído no index.html e no cache do app). Nenhum dado salvo é alterado.

## Parte 3 — diálogo único "Registrar" (feita)
- Os botões "+ Questões", "+ Lançar resultado" e "+ Resultado" viraram **Registrar** (nas linhas de revisão: **Registrar questões**).
- Um só diálogo, de cima para baixo: **Disciplina → Conteúdo → Data**; caixa "Estudei este conteúdo nesta data" (só aparece se o conteúdo ainda não foi iniciado); **Questões** (feitas, acertos, origem) com placar automático; e, se houver erros, **Onde você errou?** para anotar os subtópicos (já viram foco nas revisões e entram no Caderno de erros).
- Ao salvar, um aviso resume tudo: estudo, questões, subtópicos e as datas das revisões.
- Vincular a um tema de residência ficou em "Vincular a um tema de residência" (opcional, recolhido), e é preenchido sozinho quando possível.
- Editar um lançamento antigo continua abrindo o diálogo original (nada foi perdido).
- Novo arquivo: `registrar.js` (já incluído no index.html e no cache do app).

## Ajuste — busca de tema de residência (feito)
- No diálogo de questões (novo "Registrar" e o antigo "Editar registro"), o campo **Tema de residência** deixou de ser uma lista com todos os temas: agora você **digita** e aparecem só os que combinam (ignora acentos e maiúsculas; até 30 resultados).
- Setas e Enter escolhem pelo teclado; apagar o texto e sair remove o vínculo; Esc fecha a lista sem fechar o diálogo.
- O select original continua por trás guardando o valor, então o resto do app não mudou.

## Próximas partes (sugeridas)


2. Erros dentro da revisão (focos abertos, "superei este ponto?") e selo de erros no conteúdo.
3. Relevância em destaque (selo, ordenar/filtrar) e cadastro de conteúdos em lote.
4. Limpeza das sobreposições de código e divisão do armazenamento do Firestore.
