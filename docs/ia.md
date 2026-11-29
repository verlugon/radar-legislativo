# Camada de IA

A IA é o que diferencia o Radar de um pipeline genérico: ela decide **o tema** de cada proposição, escreve
**o resumo** que o executivo lê no alerta e no e-mail, e entra no cálculo da **relevância** que escolhe o
que é alertado e o Top 5 da semana. Foram usados os dois caminhos do desafio (A e B).

## Como funciona

| Etapa | Como | Modelo |
|---|---|---|
| **Caminho A — tema** | embedding de cada proposição × embedding de 12 temas (nome + descrição em `config/temas.yaml`); o tema é o de maior similaridade de cosseno, calculada no próprio PostgreSQL (pgvector, índice HNSW). Abaixo de 0,30 de similaridade, a proposição fica em "Outros" | `text-embedding-3-small` |
| **Caminho B — resumo** | ementa + contexto (tema, órgão, regime, último despacho) → resumo de até 350 caracteres, nível de impacto e setores afetados, em JSON com schema estrito | `gpt-4o-mini` |
| **Relevância** (sem custo) | 0,30 × peso do tipo (PEC 1,0 · MPV 0,9 · PLP 0,8 · PL 0,6 · PDL 0,5) + 0,25 × tema crítico + 0,20 × impacto + 0,10 × urgência + 0,15 × em pauta nos próximos 7 dias | — |

Só os tipos que mudam regras (PL, PLP, PEC, MPV, PDL) passam pela IA. O resumo só é refeito quando a ementa
muda ou quando a versão do prompt muda; o embedding, quando o texto muda.

## Onde a IA aparece no produto

- **Alerta no Telegram (WF02):** só proposições de tema crítico (Tributário e Fiscal, Tecnologia e Inovação,
  Economia e Sistema Financeiro) com relevância ≥ 0,50; a mensagem traz tema, impacto e o resumo.
- **E-mail semanal (WF03):** Top 5 por relevância, com tema e resumo.
- **Painéis:** proposições por tema e por semana, tramitação por tema, setores afetados, proposições
  semelhantes (vizinhos mais próximos pelo embedding), relevância e impacto na lista de proposições.

## Qualidade medida

- **Acurácia contra os temas oficiais da Câmara:** 85,9% na base inteira (9.817 proposições avaliadas,
  cobertura de 99,6%; avaliação de 27/11/2026).
- **Sem vazamento:** como o texto embutido inclui os temas oficiais, a avaliação honesta embute de novo uma
  amostra **sem** eles: acerto de **82,7%** no tema principal (amostra de 300, em 27/11/2026; na avaliação
  anterior, com 500, foram 81%). É esse o número mostrado nos painéis (notebook
  `notebooks/02_avaliacao_ia.ipynb` e `python -m radar ai avaliar`).
- Ajuste que mais ajudou: enriquecer a descrição de "Tecnologia e Inovação" com radiodifusão e outorgas de
  rádio e TV (377 renovações de rádio caíam em "Meio Ambiente e Energia"): de 72% para 81% sem vazamento,
  por menos de US$ 0,0001.

## Custo controlado

- **Antes de rodar em escala**, um teste com 5 proposições (US$ 0,0011) comparou `gpt-4o-mini` e
  `gpt-5-nano`; outro, com 50, validou o prompt v4. Só então a base foi processada.
- **Teto por execução** (`IA_ORCAMENTO_MAX_USD`): a projeção é verificada antes de cada lote; se o teto for
  atingido, a carga termina como parcial e o restante fica para o dia seguinte.
- **Custo real até 29/11/2026:** **US$ 2,75** no total, para cerca de 15,5 mil resumos e 10,2 mil embeddings
  de proposições (incluindo testes, avaliações e a troca do prompt v3 para v4). Um resumo custa cerca de
  US$ 0,00018. Cada chamada é registrada em `ops.custos_ia` e aparece no painel Operação e Qualidade.

## Prompts

Fonte da verdade: `src/radar/ai/prompts.py` (o texto abaixo é conferido contra o código). Versão atual:
**`resumo-v4`**. Cada resumo grava a versão usada em `gold.fato_proposicao.ia_prompt_versao`.

### Histórico

| Versão | Data | Mudança |
|---|---|---|
| `resumo-v2` | SPEC V3 | Prompt original da especificação. |
| `resumo-v3` | 23/11/2026 | Ajustes do teste com 5 proposições (gpt-4o-mini × gpt-5-nano): o resumo começa pelo verbo e não repete "O PL X/AAAA propõe…"; setores vêm de uma lista fechada (enum no schema) com nomes de 1 a 3 palavras; reforço para não citar leis, órgãos ou efeitos que não estejam no texto; critério de impacto "medio" explicitado. |
| `resumo-v4` | 27/11/2026 | "Serviços" aparecia em 89% dos resumos. Setores passam a ser os DIRETAMENTE afetados, do mais ao menos afetado, com exemplos do setor específico; "Serviços" só para regras que valem para prestadoras de serviços em geral (ISS, terceirização, profissões liberais), nunca para serviço público, assistência, segurança, trânsito, saúde ou educação; "Setor Público" só quando a mudança recai sobre o governo. Teste com 50 proposições: "Serviços" caiu de 42/50 (v3) para 7/50; média de 3,3 para 3,0 setores por resumo. Resumos feitos com outra versão do prompt voltam à fila automaticamente. |

### Modelo e parâmetros

`gpt-4o-mini`, `temperature=0.2`, `max_tokens=300`, `response_format=json_schema` (estrito).
Escolhido no teste de 23/11/2026: resumos mais enxutos e sempre dentro do limite; o `gpt-5-nano`
foi mais barato, mas passou do limite de caracteres e acrescentou informações fora da ementa.

### System

```text
Você é um analista sênior de relações governamentais no Brasil.
Sua tarefa é explicar proposições legislativas da Câmara dos Deputados para executivos
de empresas que NÃO são advogados. Seja factual, neutro e objetivo. Use apenas o que está
no texto fornecido: não cite leis, órgãos, tributos ou efeitos que não apareçam nele.
Responda sempre em português do Brasil.
```

### User (template)

```text
Proposição: {sigla_tipo} {numero}/{ano}
Tema classificado: {tema_ia}
Ementa: {ementa}
Ementa detalhada / palavras-chave: {ementa_detalhada}
Órgão atual: {orgao_situacao} | Regime: {regime}
Último despacho: {ultimo_despacho}

Gere:
1. "resumo_executivo": até 3 linhas (no máximo 350 caracteres), linguagem clara,
   dizendo O QUE a proposição muda e QUEM é afetado. Comece pelo verbo (ex.: "Cria…",
   "Altera…", "Proíbe…"); não repita o tipo e o número da proposição.
2. "nivel_impacto": "baixo", "medio" ou "alto" para empresas e o mercado
   (homenagens, títulos e datas comemorativas = "baixo"; mudanças tributárias, regulatórias
   ou de obrigações empresariais amplas = "alto"; efeitos restritos a um setor ou região = "medio").
3. "setores_afetados": de 1 a 4 setores econômicos DIRETAMENTE afetados, da lista permitida, do mais
   afetado ao menos afetado. Prefira sempre o setor específico: escolas e universidades → "Educação";
   hospitais, medicamentos e planos de saúde → "Saúde"; ônibus, aplicativos de transporte, frete e
   rodovias → "Transporte e Logística"; bancos, crédito e seguros → "Financeiro"; telefonia, internet e
   dados → "Tecnologia e Telecomunicações"; lojas e consumidor → "Comércio".
   "Serviços" é exceção: antes de usá-lo, confira se a proposição muda regras para EMPRESAS
   PRESTADORAS DE SERVIÇOS como um todo (ex.: ISS, terceirização, profissões liberais). Se não mudar,
   NÃO use "Serviços". Nunca use "Serviços" para serviço público, atendimento ao cidadão, assistência
   social, segurança, trânsito, saúde ou educação — use o setor correspondente. Use "Setor Público" SÓ
   quando a mudança recair sobre órgãos, servidores, compras ou contas do governo. Na dúvida, escolha
   menos setores.
```

### Schema da resposta

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": [
    "resumo_executivo",
    "nivel_impacto",
    "setores_afetados"
  ],
  "properties": {
    "resumo_executivo": {
      "type": "string"
    },
    "nivel_impacto": {
      "type": "string",
      "enum": [
        "baixo",
        "medio",
        "alto"
      ]
    },
    "setores_afetados": {
      "type": "array",
      "items": {
        "type": "string",
        "enum": [
          "Agronegócio",
          "Comércio",
          "Construção e Imobiliário",
          "Cultura e Entretenimento",
          "Educação",
          "Energia",
          "Financeiro",
          "Indústria",
          "Meio Ambiente",
          "Mineração e Petróleo",
          "Saúde",
          "Segurança e Defesa",
          "Serviços",
          "Setor Público",
          "Tecnologia e Telecomunicações",
          "Terceiro Setor",
          "Transporte e Logística",
          "Turismo"
        ]
      }
    }
  }
}
```

### Textos dos embeddings (`text-embedding-3-small`)

- Tema: `Tema: {nome}. {descricao}` (de `config/temas.yaml`).
- Proposição: `{sigla_tipo}. {ementa}. Palavras-chave: {keywords}. Temas oficiais: {temas}` (partes nulas omitidas).
