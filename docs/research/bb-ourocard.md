# Pesquisa Técnica: Fatura de Cartão Banco do Brasil / Ourocard

**Data da pesquisa:** 25 de novembro de 2026  
**Contexto do projeto:** `card-statement-importer` (leitor de faturas de cartão, minimização de dados e conciliação).  
**Objetivo:** Levantar a disponibilidade de formatos de exportação, viabilidade de leitura de faturas em aberto, estrutura dos lançamentos e presença de dados pessoais na fatura do cartão Banco do Brasil (Ourocard).

---

## 1. Formatos de Download Disponíveis Hoje

### 1.1 Tabela Comparativa: Fatura do Cartão vs. Extrato da Conta Corrente

| Formato | Fatura do Cartão (Ourocard) | Extrato da Conta Corrente | Observações / Canais | Status |
| :--- | :---: | :---: | :--- | :---: |
| **PDF** | **Sim** (App BB, App Ourocard, IB, WhatsApp) | **Sim** (App BB, Internet Banking) | Formato oficial e padrão para faturas e extratos. | **Confirmado** |
| **CSV** | **Não** (indisponível nativamente) | **Sim** (apenas Internet Banking) | No extrato CC, exporta via ícone de salvar no IB. Na fatura de cartão, não há botão de exportação nativo. | **Confirmado** |
| **OFX** | **Não** (indisponível nativamente) | **Sim** (apenas Internet Banking) | No extrato CC, é listado como *Money 2000+ (ofx)* ou *Money 100/102*. Inexistente no menu de faturas atual. | **Confirmado** |
| **TXT** | **Não** | **Sim** (apenas Internet Banking) | Extrato de CC possui opção de arquivo de texto simples. | **Confirmado** |
| **XLSX** | **Não** (indisponível nativamente) | **Não direto** (usa CSV / conversão) | O banco não gera arquivo `.xlsx` proprietário; usuários usam conversores ou copiam da tela. | **Confirmado** |
| **BBT** | **Não** | **Sim** (Internet Banking / Gerenciador) | Formato proprietário legado do BB voltado a contabilidade e conciliação de **conta corrente** (PJ/governo/condomínio). | **Confirmado** |

### 1.2 Detalhamento por Canal

#### Fatura do Cartão (Ourocard):
- **App BB (Mobile):** Disponibiliza a fatura fechada exclusivamente em **PDF** (*Menu > Cartões > Extrato da fatura / Consultar fatura > Baixar fatura* ou *Compartilhar*).
- **App Ourocard (Mobile):** Disponibiliza exclusivamente em **PDF** (*Outras opções > 2ª via da fatura > Salvar ou Compartilhar*).
- **WhatsApp Oficial do BB (`61 4004-0001`):** Envia o arquivo da fatura em **PDF** ou o código de barras/código Pix.
- **Internet Banking (Desktop / Navegador PF):** Na rota *Cartões > Fatura / Extrato da Fatura*, o documento é gerado para visualização e impressão em **PDF**. Ao contrário da área de conta corrente, **não existe menu de exportação para OFX, CSV ou Excel** para faturas de cartão de crédito no autoatendimento pessoa física atual.

#### Extrato da Conta Corrente (para contraste):
- No Internet Banking (*Conta Corrente > Extrato*), há um ícone de download/disquete com as opções:
  - *Money 2000+ (ofx)* e *Money 100/102 (ofx)*;
  - *Arquivo CSV (csv)*;
  - *Arquivo TXT (txt)*;
  - *BBT (.bbt)*;
  - Impressão / Salvar como PDF.
- Softwares de gestão e ERPs brasileiros (Conta Azul, Bling, Nibo, Organizze) documentam amplamente a exportação OFX do BB para contas correntes, mas ressaltam que faturas de cartão do BB exigem **leitura de PDF**, importação de planilha preenchida manualmente ou integração via **Open Finance** (API).

---

## 2. Download da Fatura em Aberto (Antes do Fechamento)

### 2.1 Situação e Formatos

- **Visualização em Tela:** **Sim (Confirmado)**. Tanto no App BB, no App Ourocard quanto no Internet Banking, o cliente visualiza compras recentes e o saldo acumulado do ciclo atual em tempo real (*Linha do tempo / Lançamentos em aberto*).
- **Download Estruturado (CSV / OFX):** **Não existe (Confirmado)**. O BB não oferece download estruturado de faturas abertas (ao contrário do Nubank, onde o CSV da fatura aberta pode ser exportado pelo app/solicitado por e-mail).
- **Download em PDF Oficial:** **Indisponível antes do fechamento (Confirmado)**. O arquivo PDF oficial da fatura (com código de barras, boleto de compensação, sumário de encargos e demonstrativo consolidado) só é gerado **após o fechamento do ciclo** (data de corte).
- **Contorno de Impressão (Internet Banking):** **Possível via navegador (Suposição fundamentada / Comportamento observado)**. No Internet Banking, o usuário pode acessar a visualização de lançamentos em aberto e acionar a impressão do navegador (`Ctrl + P` -> *Salvar como PDF*). Esse arquivo gerado tem layout de impressão web (HTML impresso), diferente do layout gráfico do PDF da fatura oficial fechada.

---

## 3. Estrutura Conhecida do Formato de Fatura (PDF)

Como o PDF é o único formato real disponível para download da fatura do Ourocard, a estrutura abaixo refere-se ao layout padrão do documento PDF:

### 3.1 Cabeçalho e Metadados do Documento
- **Identificação do Emissor:** Logomarca do Banco do Brasil, identificador Ourocard e bandeira do cartão (Visa, Elo, Mastercard).
- **Identificação da Conta / Contrato:** Agência e conta corrente vinculada (quando cliente correntista), número do contrato/cartão.
- **Datas:**
  - **Data de Vencimento:** Formato `DD/MM/AAAA` em destaque.
  - **Data de Fechamento / Período da Fatura:** Intervalo do ciclo de faturamento (`DD/MM/AAAA a DD/MM/AAAA`).
  - **Melhor dia de compra:** Data do ciclo seguinte.
- **Resumo Financeiro (Gabarito / Balanço):**
  - *Saldo anterior (R$)*;
  - *Pagamentos e créditos (R$)*;
  - *Compras e débitos (R$)*;
  - *Total da fatura (R$)*;
  - *Pagamento mínimo (R$)*;
  - *Opções de parcelamento de fatura*.
- **Quadro de Limites de Crédito:**
  - Limite total concedido;
  - Limite utilizado;
  - Limite disponível para compras à vista, parceladas e saques.

### 3.2 Delimitador e Encoding
- **Delimitador:** Não se aplica diretamente por ser documento binário PDF. Quando o texto é extraído (via `pdf.js` ou `pdfplumber`), os dados são dispostos em blocos de texto posicionados por coordenadas cartesianas $(x, y)$.
- **Encoding:** Internamente, os fluxos de texto do PDF utilizam fontes embutidas (Type0/TrueType com Identity-H ou WinAnsiEncoding). Ao ser extraído pelo leitor no navegador, resulta em strings Unicode padrão (UTF-8).
- **Convenção de Conversões para CSV (quando feitas por terceiros):** Delimitador `;`, encoding UTF-8 com BOM, e separador decimal por vírgula (`R$ 1.234,56`).

### 3.3 Formato de Data e Valor
- **Data do Lançamento:** Apresentada como `DD/MM` (dia e mês sem o ano na linha) ou `DD/MM/AAAA` conforme a variação do layout. O ano precisa ser deduzido do período de competência da fatura.
- **Valor Monetário:** Padrão brasileiro `1.234,56` (ponto como separador de milhar, vírgula para centavos).
- **Sinal / Tipo:** Compras aparecem com valor positivo (débito). Estornos e pagamentos costumam aparecer com sinal negativo (`-123,45`), sufixo `C` (crédito) ou agrupados sob a coluna/seção de créditos.

### 3.4 Compras Parceladas
- **Padrão no Histórico:** O detalhamento da transação inclui explicitamente o marcador:  
  `ESTABELECIMENTO PARC XX/YY` (exemplo: `LOJA EXEMPLO PARC 02/10`).
- **Comportamento:** Apenas o valor da parcela corrente é cobrado no ciclo. Não há geração automática das parcelas futuras no arquivo atual.

### 3.5 Estornos e Reembolsos
- Aparecem com o nome do estabelecimento antecedido ou sucedido por `ESTORNO`, `CANCELAMENTO` ou listados com valor negativo/crédito no extrato de movimentação.

### 3.6 Pagamentos de Fatura
- Lançados como créditos na seção de movimentação ou no resumo de créditos com descrições do tipo:
  - `PAGAMENTO FICHA COMPENSACAO`
  - `PAGTO DEBITO CONTA`
  - `PAGAMENTO AUTOATENDIMENTO`
  - `PAGAMENTO PIX`

### 3.7 IOF, Tarifas e Encargos
- Listados como despesas no corpo da fatura:
  - `IOF COMPRA EXTERIOR` ou `IOF TRANSACAO EXTERIOR`;
  - `IOF ROTATIVO`, `IOF PARCELAMENTO`;
  - `ENCARGOS FINANCEIROS`, `JUROS DE MORA`, `MULTA POR ATRASO`;
  - `ANUIDADE DIFERENCIADA` (podendo ter indicação de parcela: `ANUIDADE DIFERENCIADA PARC 03/12`).

### 3.8 Cartões Adicionais
- **Consolidação:** Todos os cartões vinculados à conta vêm na mesma fatura.
- **Agrupamento:** As transações são agrupadas por portador/cartão. Cada bloco inicia com um subcabeçalho identificando o titular ou portador adicional e os últimos dígitos do cartão:  
  `OUROCARD [BANDEIRA] [CATEGORIA] - [NOME DO PORTADOR] - FINAL XXXX`.

### 3.9 Moeda Estrangeira e Transações Internacionais
- Lançadas em seção própria ou destacadas com:
  - Data da compra;
  - Descrição da transação e país/cidade;
  - Valor na moeda de origem / dólar dos EUA (`US$`);
  - Taxa de câmbio / cotação do dólar utilizada pelo BB na data do gasto (Circular Bacen nº 3.918);
  - Valor convertido em Reais (`R$`);
  - Linha separada para o `IOF COMPRA EXTERIOR`.

---

## 4. Dados Pessoais na Fatura do Banco do Brasil

A fatura do Banco do Brasil contém expressiva carga de dados pessoais, o que torna as regras da seção **Dados pessoais** do `docs/SPEC.md` mandatórias e críticas.

| Dado Pessoal | Presença na Fatura | Onde aparece | Status |
| :--- | :---: | :--- | :---: |
| **Nome Completo** | **Sim** | Cabeçalho da fatura, ficha de compensação (boleto) e blocos de cartões adicionais. | **Confirmado** |
| **CPF do Titular** | **Sim** | Na ficha de compensação bancária (obrigatório pelas normas FEBRABAN de cobrança registrada) e no cabeçalho cadastral. Também é a senha padrão para desbloqueio do PDF quando protegido. | **Confirmado** |
| **Número do Cartão Completo** | **Não** | **Mascarado por segurança**. Exibe apenas os **últimos 4 dígitos** (ex.: `•••• •••• •••• 1234` ou `FINAL 1234`), em estrito cumprimento às normas do PCI DSS. | **Confirmado** |
| **Endereço Residencial** | **Sim** | No rodapé do boleto de cobrança / cabeçalho postal da fatura impressa ou digital completa. | **Confirmado** |
| **Agência e Conta Corrente** | **Sim** | Identificadas no cabeçalho quando o cliente possui cartão múltiplo/correntista. | **Confirmado** |
| **Limites de Crédito e Saldo** | **Sim** | Resumo financeiro do cliente no topo da fatura. | **Confirmado** |

### Implicações Diretas para o Projeto (`card-statement-importer`)
1. **Regra de Minimização:** O parser do BB deve processar as páginas ignorando completamente o cabeçalho superior e o boleto bancário final (onde residem o CPF, endereço e nome).
2. **Varredura de CPF no CI:** Como o CPF aparece no texto extraível do PDF do BB, amostras reais versionadas por engano quebrariam o pipeline de CI (que já prevê falha se encontrar padrão de CPF). Fixtures do BB devem ser anonimizadas com geradores fictícios.
3. **Cartões Adicionais:** Apenas os 4 últimos dígitos do cartão devem ser propagados para o modelo de domínio (`last4`), descartando o nome civil do portador adicional.

---

## 5. Resumo e Nível de Confiança

- **Nível de confiança:** **ALTO (95%)**.
- **Resumo Executivo:**
  - O Banco do Brasil **só disponibiliza a fatura do cartão de crédito em PDF** (App BB, App Ourocard, Internet Banking e WhatsApp). Não existe download nativo em CSV, XLSX, OFX, TXT ou BBT para cartão de crédito (esses formatos pertencem exclusivamente ao extrato de conta corrente).
  - A fatura **em aberto não pode ser baixada** em arquivo estruturado nem em PDF oficial (que só existe após o fechamento). Apenas é visível em tela ou imprimível via navegador (`Ctrl+P`).
  - O PDF da fatura contém **Nome completo, CPF completo (no boleto), endereço, agência e conta**. O número do cartão é sempre mascarado (apenas os 4 últimos dígitos).
  - As compras parceladas seguem a sintaxe `ESTABELECIMENTO PARC XX/YY`. Transações de adicionais são agrupadas por blocos com cabeçalho de portador. Valores positivos representam compras e negativos representam pagamentos/estornos.
  - Para o desenvolvimento do leitor do BB no `card-statement-importer`, o leitor deverá ser um **parser de PDF** (usando `pdf.js`), focado na extração da tabela de lançamentos por coordenadas e descarte estrito das seções cadastrais e do boleto.

---

## 6. Fontes Consultadas

1. **Portais e Documentação Oficial do Banco do Brasil:**
   - Central de Ajuda e Faturas Ourocard (`bb.com.br/cartoes`).
   - Portal de Atendimento e 2ª via de faturas BB.
2. **Centrais de Ajuda de ERPs e Contabilidade:**
   - [Conta Azul: Como exportar extrato do Banco do Brasil em OFX](https://ajuda.contaazul.com) (confirmação de que OFX é apenas para conta corrente, não para fatura de cartão).
   - [Nibo e Bling: Exportação de extrato bancário no BB](https://suporte.bling.com.br).
3. **Comunidade Técnica e Projetos Open Source:**
   - `maxiwell/ofx-bot`: Script Selenium demonstrando fluxo de exportação bancária.
   - `cielioqueiroz/controle-financeiro`: Implementação de parser de extrato do BB em TypeScript/React (`bb-extrato.ts`), confirmando colunas e formatos de lançamento de conta corrente.
4. **Normativas Bancárias:**
   - Banco Central do Brasil (BACEN) — Circular nº 3.918/2018 (regras de câmbio para compras internacionais no cartão).
   - FEBRABAN — Regras de Cobrança Registrada (obrigatoriedade de CPF e endereço do pagador no boleto de compensação).
   - PCI Security Standards Council (PCI DSS) — Requisito 3.3 (proibição de exibição de PAN completo, autorizando apenas os últimos 4 dígitos).
