# Contratos de dados e fixtures

Todos os dados deste repositório são **fictícios**. Ver `docs/SPEC.md`, seção "Dados pessoais".

## Convenção de sinal

No modelo normalizado, `amountCents` é um inteiro em centavos:

- **positivo = débito** (compra, tarifa)
- **negativo = crédito** (estorno, pagamento)

O CSV do Nubank já usa essa convenção, então o leitor não inverte o sinal.

## Linha normalizada (`NormalizedLine`)

| Campo | Tipo | Observação |
| --- | --- | --- |
| `sourceLine` | número | Linha física no arquivo (1 = cabeçalho). Base do ID estável. |
| `date` | `AAAA-MM-DD` | Data da compra. |
| `description` | texto | Como veio no arquivo. |
| `normalizedDescription` | texto | Sem acento e pontuação, minúscula. Usado nas comparações. |
| `amountCents` | inteiro | Ver convenção de sinal. |
| `kind` | `compra` \| `estorno` \| `pagamento` \| `tarifa` \| `desconhecido` | `desconhecido` exige revisão. |
| `installment` | `{ n, total }` opcional | Só quando o título traz `Parcela n/total`. |
| `cardLast4` | texto opcional | Só os 4 últimos dígitos. O CSV do Nubank não traz. |

### Regras de classificação (Nubank)

| Descrição começa com | Sinal esperado | Tipo |
| --- | --- | --- |
| `Pagamento recebido`, `Pagamento em`, `Pagamento de fatura` | negativo | `pagamento` |
| `Estorno` | negativo | `estorno` |
| `IOF`, `Juros`, `Multa`, `Mora`, `Encargo(s)`, `Anuidade`, `Tarifa` | positivo | `tarifa` |
| qualquer outra | positivo | `compra` |
| qualquer outra | negativo | `desconhecido` |
| qualquer | sinal contrário ao esperado, ou zero | `desconhecido` |

## IDs

- **Lote:** `b_` + 24 primeiros hex do SHA-256 do JSON `[hashDosBytes, perfil, banco, cartão.trim(), mês]` (array, sem espaços). O vetor de teste fica em `src/domain/ids.test.ts`.
- **Lançamento:** `<idDoLote>_l<sourceLine>`, por exemplo `b_3f2a…_l3`.

## Gastos existentes (entrada, `schemaVersion: 1`)

```json
{
  "schemaVersion": 1,
  "expenses": [
    { "id": "gasto-jantar", "date": "2026-10-27", "description": "Jantar", "amountCents": 8790, "card": "Nubank Alexandre" }
  ]
}
```

`id` é único e `card` é opcional. Itens inválidos são apontados pelo índice e os demais são aproveitados.

## Exportação JSON v1 (saída, implementada na semana 3)

```json
{
  "schemaVersion": 1,
  "batchId": "b_…",
  "bank": "nubank",
  "card": "Nubank Alexandre",
  "referenceMonth": "2026-11",
  "items": [
    { "id": "b_…_l2", "date": "2026-10-16", "description": "Padaria Pão Quente", "amountCents": 1250, "kind": "compra" }
  ],
  "links": [
    { "lineId": "b_…_l9", "existingExpenseId": "gasto-jantar" }
  ]
}
```

## Fixtures e resultado esperado

**Alexandre: valide esta seção.** Se algum resultado esperado estiver errado, a regra muda antes do código.

### `fixtures/nubank/fatura-ficticia.csv`

| Linha | Descrição | Valor | Tipo esperado | Nota |
| --- | --- | --- | --- | --- |
| 2 | Padaria Pão Quente | 12,50 | compra | |
| 3 | Cafeteria Grão Fino | 8,90 | compra | Café idêntico ao da linha 4. |
| 4 | Cafeteria Grão Fino | 8,90 | compra | ID diferente do da linha 3. |
| 5 | Loja Fictícia Móveis - Parcela 2/6 | 149,90 | compra | Parcela `{2, 6}`, sem parcelas futuras. |
| 6 | Mercado Bom Preço | 231,47 | compra | Dois gastos existentes com mesma data e valor (ambiguidade). |
| 7 | Estorno de "Loja Exemplo Online" | −59,90 | estorno | |
| 8 | Pagamento recebido | −850,00 | pagamento | |
| 9 | Restaurante Sabor, Arte & Cia | 87,90 | compra | Descrição com vírgula. Bate com "Jantar de aniversário". |
| 10 | Streaming Exemplo | 39,90 | compra | |
| 11 | IOF de "Loja Internacional Exemplo" | 1,17 | tarifa | |
| 12 | Loja Internacional Exemplo | 33,42 | compra | |
| 13 | Crédito de ajuste | −10,00 | desconhecido | Exige revisão. |
| 14 | Farmácia Saúde Já | 45,30 | compra | Gasto existente de mesmo valor, mas em outro cartão: não deve sugerir. |
| 15 | Juros de mora | 4,12 | tarifa | |

Total das compras: **R$ 618,19**.

### Retratos da fatura em aberto

| Arquivos | Cenário |
| --- | --- |
| `aberta-retrato-1.csv` → `aberta-retrato-2.csv` | 3 compras e depois as mesmas 3 mais 2 novas. Após confirmar as sugestões, a exportação traz só as 2 novas. |
| `cafe-retrato-1.csv` → `cafe-retrato-2.csv` | 1 café e depois 2 cafés idênticos: só um pode ser vinculado ao já importado. |
| `pendente-retrato-1.csv` → `pendente-retrato-2.csv` | `Pg *Loja Exemplo` vira `Loja Exemplo Ltda` com a mesma data e valor: sugestão fraca. |

### `fixtures/nubank/com-erros.csv`

| Linha | Resultado esperado |
| --- | --- |
| 2 | Válida. |
| 3 | Erro: data inválida (mês 13). |
| 4 | Erro: descrição vazia. |
| 5 | Erro: valor com vírgula (o CSV do Nubank usa ponto). |
| 6 | Erro: colunas a mais. |
