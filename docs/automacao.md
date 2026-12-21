# Automação com n8n

Quatro workflows rodam sozinhos no n8n da VPS. Os arquivos `.json` estão em `n8n/workflows/` para importar em
outro n8n (as credenciais não vão no arquivo; o chat do Telegram fica como `<TELEGRAM_CHAT_ID>`).

| Workflow | Quando | O que faz | Onde a IA aparece |
|---|---|---|---|
| **WF01 — ingestão diária** | todo dia, 05:00 | inicia a carga no runner, acompanha até o fim (consulta a cada 5 min), gera e publica os painéis, avisa no Telegram (sucesso ou carga parcial) e atualiza a cópia de leitura no Supabase | tema, resumo e relevância calculados na própria carga |
| **WF02 — alertas no Telegram** | todo dia, 11:00 | envia cada proposição nova de **tema crítico** com relevância ≥ 0,50 e registra o envio (não repete) | só existe por causa da classificação: o tema crítico e a relevância vêm da IA, e a mensagem leva o resumo executivo |
| **WF03 — e-mail semanal** | segunda, 11:00 | envia o Top 5 da semana por relevância, com tema e resumo | ranking pela relevância (tipo, tema crítico, impacto, urgência, pauta) |
| **WF99 — tratamento de erro** | quando outro workflow falha | avisa no Telegram qual workflow falhou e em que nó | — |

Alerta e e-mail saem às 11:00 para dar margem à carga das 05:00, que levava de 1 a 2 h e, na reta final antes
do recesso (dezembro), passou de 3 h com o dobro de proposições em tramitação e chegou a terminar perto das 10:40 (de 21/12/2026 em diante, a carga começa
às 05:00 e alerta e e-mail saem às 11:00). Até 06/12/2026 eles rodavam às 09:00 e às 08:00, e o e-mail de segunda chegou a sair antes
de a carga do dia terminar; entre 07/12 e 20/12/2026 foram às 10:00, com a carga às 06:00.

Temas críticos (`config/temas.yaml`): Tributário e Fiscal, Tecnologia e Inovação, Economia e Sistema
Financeiro.

## Execuções bem-sucedidas

**WF01 — ingestão diária.** Execução agendada de 13/12/2026, 06:00: 4 h 16 min e 51 consultas de 5 min, do
início da carga à publicação dos painéis, ao aviso de sucesso e à cópia de leitura no Supabase. À esquerda, as
execuções diárias anteriores, todas bem-sucedidas.

![WF01 — ingestão diária](imagens/n8n_WF01_ingestao_diaria.png)

Como chega no Telegram: o aviso de carga concluída (10/12, 09:25) e, logo abaixo, os alertas do WF02 das 10:00.
Quando um endpoint falha, a carga termina como parcial e o aviso diz qual (11/12):

<img src="imagens/telegram_alertas.png" alt="Telegram: aviso de carga concluída e alertas de proposições de tema crítico com tema, impacto, resumo e link" width="420"> <img src="imagens/telegram_carga_parcial.png" alt="Telegram: aviso de carga parcial com os endpoints que falharam, aviso de sucesso do dia seguinte e alertas" width="420">

**WF02 — alertas no Telegram.** Execução de 12/12/2026, 10:00: 12 alertas enviados e marcados como enviados.

![WF02 — alertas no Telegram](imagens/n8n_WF02_alertas_telegram.png)

Cada alerta leva o que a IA produziu: **tema** e **impacto** na primeira linha e o **resumo executivo** no texto
(ver as imagens do Telegram acima).

**WF03 — e-mail semanal.** Top 5 consultado no banco, e-mail montado em HTML e enviado (07/12/2026, reenvio
depois de reconectar o Gmail; as duas falhas da manhã aparecem em vermelho à esquerda).

![WF03 — e-mail semanal](imagens/n8n_WF03_email_semanal_top5.png)

Como chega na caixa de entrada (segunda, 14/12/2026, 10:00, enviado sozinho pelo agendamento; destinatários
ocultos): as 5 proposições mais relevantes da
semana, cada uma com o **tema** classificado pela IA, o **resumo executivo** e o link para a Câmara.

<img src="imagens/email_semanal_top5.png" alt="E-mail Radar Legislativo — Top 5 da semana, com cinco proposições, tema, resumo e link" width="640">

**WF99 — tratamento de erro.** Aviso de erro enviado ao Telegram.

![WF99 — tratamento de erro](imagens/n8n_WF99_error_handler.png)

Na prática (07/12/2026): a autorização do Gmail expirou e o WF03 falhou às 08:00 e às 10:00; o WF99 avisou no
Telegram nas duas vezes, com o workflow e o nó que falharam (o link da execução no n8n está oculto na imagem).

<img src="imagens/telegram_aviso_de_falha.png" alt="Telegram: avisos do WF99 sobre a falha do WF03 no nó de envio do Gmail" width="420">

## Como a carga longa é orquestrada

Uma carga leva de 30 min a mais de 4 h. Em vez de uma chamada HTTP aberta todo esse tempo (que cairia por
tempo limite), o runner trabalha de forma assíncrona:

```mermaid
sequenceDiagram
    participant N as n8n (WF01)
    participant R as Runner
    participant B as PostgreSQL
    N->>R: POST /run (token)
    R-->>N: 202 + número do job
    R->>B: extração → Bronze → Silver → Gold → IA → marts
    loop a cada 5 min
        N->>R: GET /jobs/{id}
        R-->>N: running / success / partial
    end
    N->>R: POST /dashboard/build
    N->>R: POST /dashboard/publish
    R-->>N: commit no gh-pages
    N->>N: aviso no Telegram (sucesso ou parcial)
```

- **Uma execução por vez:** um segundo pedido recebe 409.
- **Token** em todas as rotas (comparação em tempo constante); o runner não tem porta pública.
- **Teto de custo de IA** por execução; se atingido, a carga termina como parcial e o restante fica para o
  dia seguinte.
- **Falhas** de um endpoint não derrubam a carga (status "parcial", registrado em `ops`); falha de um
  workflow aciona o WF99.

Histórico das execuções, duração e custo de cada uma: painel **Operação e Qualidade**.
