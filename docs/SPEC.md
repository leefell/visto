# Importador de faturas de cartão

**Status** · Proposta v0.4. Inclui uso por mais de uma pessoa (cada uma no seu aparelho), conferência linha a linha com exportação para planilha, tratamento de dados pessoais, tipo `tarifa`, sugestão fraca de repetição, exportação v1 com `items` e `links` e o formato da fatura do Banco do Brasil/Ourocard.

**Mudanças desde a v0.3**

- A fatura do Ourocard só existe em PDF (ver `docs/research/bb-ourocard.md`). CSV, OFX, TXT, XLSX e BBT são formatos do extrato da conta corrente, não da fatura. O leitor do BB passa a ser um parser de PDF.
- A fatura em aberto do Ourocard não pode ser baixada. O PDF só sai depois do fechamento.
- O CSV do Nubank foi confirmado com um arquivo real.

**Mudanças desde a v0.2**

- Mais de uma pessoa usa o app: Alexandre (com organizaME) e a mãe dele (conferência da fatura do Banco do Brasil/Ourocard). Cada pessoa usa seu próprio aparelho e o navegador pode ter perfis locais. Não há contas nem servidor.
- Novo caso de uso: conferir a fatura linha a linha e baixar uma planilha (CSV para Excel), substituindo a digitação manual.
- Nova seção **Dados pessoais**, com regras obrigatórias.
- Novo tipo de lançamento `tarifa` (IOF, juros, multa, anuidade, encargos).
- Nova sugestão fraca de repetição entre arquivos do mesmo cartão e mês, quando só a data e o valor coincidem.
- A exportação JSON v1 separa `items` (lançamentos a adicionar) de `links` (vínculos com gastos existentes).
- A estrutura do PDF do Nubank foi observada numa fatura real e o PDF passa a ser candidato a segundo leitor do Nubank.

## Objetivo

Revisar uma fatura de cartão em aberto ou fechada, conferir cada lançamento, identificar compras que já foram registradas e exportar o resultado. Há dois usos iniciais:

1. **Alexandre + organizaME** · Exportar só os lançamentos que faltam, em JSON versionado.
2. **Conferência pessoal (mãe do Alexandre)** · Hoje ela imprime a fatura, lê linha por linha e digita cada lançamento num Excel. Com o app, ela carrega a fatura, marca cada linha como conferida (ou "não reconheço") e baixa uma planilha pronta.

O projeto tem repositório próprio e uma demo acessível sem conta, com dados fictícios.

**Resultado da primeira versão** · Dada uma fatura e uma lista opcional de gastos existentes, o usuário consegue revisar as linhas, resolver correspondências e baixar um arquivo que representa sua decisão (JSON v1 ou planilha CSV).

## Usuários e perfis

- Cada pessoa usa o app no próprio aparelho. Os dados ficam só naquele navegador.
- Um mesmo navegador pode ter mais de um **perfil local** (por exemplo, "Alexandre" e "Mãe"). Cada perfil tem seus cartões, lotes e histórico separados. Trocar de perfil não mistura dados.
- Não há login, conta nem sincronização. Sincronização entre aparelhos fica fora do escopo e exigiria revisar a seção de dados pessoais.
- A interface precisa servir a quem não é técnico: textos simples em português, letra grande, uma ação principal por tela e nenhuma decisão obrigatória escondida.

## Dados pessoais

Faturas contêm dados pessoais: nome completo, limite de crédito e, no Banco do Brasil, possivelmente CPF. Regras obrigatórias:

- **Processamento só no aparelho.** O arquivo é lido no navegador e nunca enviado a servidor. A demo é estática. Não há analytics, rastreadores nem serviços de terceiros em tempo de execução.
- **Minimização na leitura.** O leitor de cada formato extrai só as linhas de lançamento. Nome do titular, CPF, endereço, limite, número completo do cartão e resumo financeiro são descartados no parser e nunca chegam ao domínio, à persistência ou à exportação. Do cartão, guarda-se no máximo os 4 últimos dígitos.
- **O arquivo original não é guardado.** Persiste-se só o hash dos bytes (para reconhecer reimportação) e as linhas normalizadas.
- **Histórico apagável.** Cada perfil tem "Apagar histórico" e o app tem "Apagar tudo deste aparelho".
- **Criptografia opcional.** O perfil pode ter uma senha local, e com ela o histórico no IndexedDB é cifrado (Web Crypto, AES-GCM, chave derivada por PBKDF2). Sem a senha, não há recuperação.
- **Nada de dados reais no repositório.** Fixtures e exemplos são fictícios. Arquivos reais ficam fora do Git (`private/`, `*.real.*`, e `.pdf` fora de fixtures). O CI falha se encontrar padrão de CPF em arquivos versionados.
- **Logs e erros sem conteúdo.** Mensagens de erro citam número da linha e motivo, nunca o conteúdo completo de linhas reais em logs ou telemetria.

## Escopo do primeiro mês

- Começar pelo CSV de fatura do Nubank, incluindo faturas em aberto. CSV e OFX podem ser solicitados com a fatura em aberto e são enviados por e-mail. O PDF está disponível para faturas fechadas. Validar o cabeçalho e os tipos de lançamento com uma amostra anonimizada ou fictícia no formato do banco.
- Receber uma lista opcional de gastos existentes por um JSON normalizado e documentado. Incluir uma lista fictícia na demo.
- Revisar, confirmar e exportar em JSON versionado (organizaME) e em planilha CSV (conferência).
- **Banco do Brasil/Ourocard sobe de prioridade**, porque é o cartão da mãe. A fatura do cartão só existe em PDF e só depois do fechamento, então o segundo leitor é um parser de PDF com pdf.js, reaproveitando `pdf-text.ts`.
- Nubank PDF e Nubank OFX ficam como candidatos a leitores seguintes.

## Fluxo de uso

1. Escolher o perfil. Carregar um arquivo ou escolher **Usar fatura de exemplo**. Exibir o banco e pedir um rótulo local para o cartão e o mês de referência, pré-preenchidos quando o arquivo trouxer essa informação com confiança (por exemplo, a data no nome `Nubank_AAAA-MM-DD.csv`).
2. Mostrar a prévia com data, descrição, valor, tipo, final do cartão (se houver) e situação de cada linha. Separar linhas válidas, linhas com erro e itens que precisam de revisão. Explicar erros com número da linha e motivo.
3. Se já houver importações para o mesmo cartão e mês de referência, comparar o novo arquivo com o histórico (ver **Regras de domínio**) e mostrar possíveis repetições antes de exportar. Opcionalmente carregar o JSON de gastos existentes e sugerir correspondências quando a data e o valor coincidirem dentro do cartão associado. Mesmo uma sugestão única exige confirmação. Quando uma compra tem vários candidatos ou o mesmo candidato aparece em várias linhas, mostrar a ambiguidade.
4. Decisões por linha válida: **Adicionar**, **Vincular a gasto existente** e **Ignorar**. Para uma provável repetição do histórico, oferecer também **Marcar como já importada**. Um gasto existente só pode receber um vínculo dentro da sessão de revisão. Linhas ambíguas, lançamentos especiais e tarifas exigem escolha explícita.
5. No modo **conferência**, cada linha tem ainda a marca **Conferido** ou **Não reconheço**, e um resumo mostra quantas linhas faltam conferir e o total.
6. Confirmar a seleção e persistir as decisões localmente. Mostrar o resultado e permitir baixar o mesmo lote novamente com os mesmos IDs. Na próxima carga de um arquivo já confirmado, abrir seu histórico.

## Regras de domínio

- Representar dinheiro em centavos inteiros. **Convenção de sinal:** no modelo normalizado, valores positivos são débitos (compras, tarifas) e negativos são créditos (estornos, pagamentos). Cada leitor converte a convenção do arquivo de origem para essa.
- Preservar a data da compra no formato ISO de data civil (`AAAA-MM-DD`) e o mês de referência (`AAAA-MM`) em campo separado. Quando o arquivo não traz o ano na linha (PDF do Nubank: `15 OUT`), o ano é deduzido do período da fatura, inclusive na virada de ano.
- Tipos de lançamento: `compra`, `estorno`, `pagamento`, `tarifa` e `desconhecido`. Estornos, pagamentos e tarifas aparecem identificados na prévia. `tarifa` cobre IOF, juros, multa, mora, anuidade e encargos: vem desmarcada por padrão e pode ser exportada como despesa por escolha explícita. O MVP exporta compras selecionadas (e tarifas escolhidas) como despesas. Um tipo desconhecido exige revisão antes de seguir.
- Uma parcela listada na fatura vale o que foi cobrado naquele ciclo. Quando o arquivo traz explicitamente número da parcela e total (`Parcela 2/6`), eles são preservados como metadados. Uma parcela nunca gera parcelas futuras automaticamente.
- Um lote local é identificado pelo hash dos bytes do arquivo e pelo contexto de perfil, banco, cartão e mês de referência. Reabrir o mesmo arquivo nesse contexto exibe o lote confirmado, inclusive após recarregar a página. É possível retomar uma prévia abandonada, e a confirmação é gravada numa única transação local.
- Linhas idênticas do mesmo arquivo são lançamentos distintos, com IDs estáveis baseados no identificador do lote e na posição original da linha.
- Cada novo arquivo do mesmo cartão e mês é um retrato da fatura naquele momento. Entre arquivos diferentes:
  - **Repetição provável** quando data, descrição normalizada e valor coincidem com o histórico.
  - **Possível repetição (sugestão fraca)** quando só data e valor coincidem e a descrição difere, como numa compra pendente que muda de nome na fatura em aberto. Aparece com destaque menor e também exige decisão.
  - Cada lançamento anterior pode ser associado a uma única linha do arquivo atual. Em caso de ambiguidade, o app mostra as alternativas e pede confirmação. Linhas que sumiram da fatura atual não alteram o histórico confirmado.
- A confirmação local e o download são etapas distintas. O download pode ser repetido sem criar um novo lote. A futura integração com o organizaME também deve tratar IDs repetidos no destino.

## Contratos de dados

| Estrutura | Campos principais |
| --- | --- |
| Linha normalizada | posição de origem, data da compra, descrição original, descrição normalizada, valor em centavos (positivo = débito), tipo, parcela opcional (`n`, `total`), final do cartão opcional |
| Gasto existente | ID, data da compra, descrição, valor em centavos, cartão opcional |
| Lote confirmado | ID, perfil, banco, rótulo do cartão, mês de referência, hash do arquivo, data de confirmação e decisões |
| Exportação JSON v1 | `schemaVersion: 1`, ID do lote, cartão, mês de referência, `items` (lançamentos a adicionar, com IDs estáveis) e `links` (pares lançamento ↔ gasto existente) |
| Planilha de conferência | CSV em UTF-8 com BOM, separador `;`, vírgula decimal: data, descrição, parcela, cartão, tipo, valor, situação (conferido / não reconheço / pendente) |

Os contratos ficam documentados em `docs/contracts.md`, junto com as fixtures.

## Formatos observados

- **Nubank CSV (fatura)** · Formato esperado `date,title,amount` em UTF-8, com data ISO, valor positivo para compra e negativo para pagamento e estorno, e parcela no título (`... - Parcela 2/6`). Confirmado com um arquivo real.
- **Nubank PDF (fatura fechada)** · Implementado (`src/readers/nubank-pdf.ts`) e validado localmente com uma fatura real: 19 lançamentos, total por titular e pagamentos batendo com o PDF. Texto extraído no navegador com pdf.js, servido pelo próprio app. `sourceLine` é a posição do lançamento na fatura. Observado numa fatura real. A seção "TRANSAÇÕES" é agrupada por titular. Cada linha traz `DD MMM` sem ano, o final do cartão (`•••• 1234`) ou um marcador NuPay, a descrição e o valor `R$ 1.234,56` (negativo com `−R$`). Estornos aparecem como `Estorno de "..."`, às vezes com uma linha de detalhe que inclui a data da compra original. Pagamentos ficam numa seção separada, `Pagamento em DD MMM`. Parcelas aparecem no título (`- Parcela 7/10`). As páginas anteriores trazem nome, limite e resumo, que devem ser descartados.
- **Banco do Brasil/Ourocard (fatura fechada)** · Só PDF (pesquisa em `docs/research/bb-ourocard.md`). O PDF traz nome, CPF, endereço, agência e conta no cabeçalho e no boleto. O leitor ignora o cabeçalho e o boleto inteiros e mantém só os 4 últimos dígitos do cartão. O PDF pode vir protegido por senha (às vezes o CPF). Parcelas aparecem como `ESTABELECIMENTO PARC XX/YY`, e cartões adicionais vêm em blocos por portador.

## Arquitetura proposta

- **Frontend** · React, Vite e TypeScript, com três passos na interface: carregar, revisar e exportar.
- **Domínio** · Funções TypeScript puras para normalizar linhas, sugerir correspondências e gerar exportações. Elas recebem os dados já lidos e retornam resultados determinísticos, fáceis de testar.
- **Leitores** · Um módulo por formato (`nubank-csv`, depois `bb-*`, `nubank-pdf`). Cada um recebe bytes ou texto e devolve só linhas normalizadas ou erros, aplicando a minimização de dados.
- **Persistência** · IndexedDB por perfil, com cifra opcional. O histórico é claro e apagável. A demo estática funciona com dados fictícios sem backend.
- **Verificação** · Vitest para regras de domínio, leitores e testes de integração do fluxo de confirmação e persistência. GitHub Actions para testes, checagem de tipos e varredura de CPF.

## Critérios de aceite

| Cenário | Resultado esperado |
| --- | --- |
| Carregar a fatura fictícia | Exibe os lançamentos e o total das compras selecionadas. |
| Duas linhas com dois cafés idênticos | As duas compras são preservadas e recebem IDs diferentes. |
| Confirmar e carregar o mesmo arquivo no mesmo cartão e mês | Reabre o lote sem criar novos lançamentos. |
| Uma fatura em aberto com 3 compras é importada. O próximo CSV traz as mesmas 3 mais 2 novas. | A prévia sugere as 3 como já importadas. Após confirmar as sugestões, a exportação traz só as 2 novas. |
| O primeiro CSV traz um café. O seguinte traz dois cafés idênticos. | Uma única compra pode ser vinculada ao café já importado. A outra pode ser adicionada como nova. |
| Uma compra pendente muda de descrição entre dois CSVs, com mesma data e valor | Aparece como possível repetição (sugestão fraca) e exige decisão. |
| Uma compra confirmada some na exportação seguinte | O lançamento do histórico permanece. |
| IFood e jantar com mesma data, valor e cartão | Sugere o vínculo e só o registra depois da escolha do usuário. |
| Dois gastos existentes com a mesma data e valor | Mostra os candidatos e espera uma decisão. |
| Dois lançamentos sugerem o mesmo gasto existente | O primeiro vínculo confirmado retira o candidato da segunda linha. |
| Estorno, pagamento, tarifa ou linha inválida | O usuário vê o motivo da exclusão ou revisão, e a linha fica fora da exportação automática. |
| Parcela 2 de 6, já cobrada | A exportação contém apenas a parcela selecionada, sem gerar as seguintes. |
| Recarregar o navegador e exportar de novo | O lote reaparece, e os IDs dos lançamentos são os mesmos. |
| Dois perfis no mesmo navegador | Lotes e histórico de um perfil não aparecem no outro. |
| Conferência linha a linha | O resumo mostra quantas linhas faltam conferir, e a planilha baixada abre no Excel com acentos, datas e valores corretos. |
| Arquivo com nome do titular e CPF no cabeçalho | Nome e CPF não aparecem em nenhuma linha normalizada, no IndexedDB nem nas exportações. |
| "Apagar tudo deste aparelho" | O IndexedDB do app fica vazio. |

## Ordem de implementação e entrega

1. **Semana 1** · Definir o CSV fictício e o JSON dos gastos existentes. Construir parser, normalização e testes. Configurar o CI com a varredura de CPF.
2. **Semana 2** · Implementar a prévia, as decisões de revisão e o modo conferência. Adicionar sugestões com confirmação.
3. **Semana 3** · Persistir as confirmações (perfis, cifra opcional, apagar), implementar as exportações JSON e CSV e testar reimportação e reexportação. Levantar o formato do BB.
4. **Semana 4** · Validar faturas reais locais (Nubank e BB), publicar a demo com fixtures fictícias e preparar o README com instruções, vídeo curto e links para os testes de duplicidade e correspondência.

## Decisões

| Decisão | Situação |
| --- | --- |
| Formato do Nubank | CSV e PDF implementados, ambos validados com faturas reais. |
| Formato do Ourocard | PDF da fatura fechada. Segundo leitor, por ser o cartão da mãe. |
| Saída | JSON v1 (`items` + `links`) para o organizaME e CSV de conferência para planilha. Integração direta fica como evolução. |
| Compras parecidas | Sugerir e pedir confirmação manual, com sugestão forte e fraca. |
| Onde roda | Navegador, cada pessoa no seu aparelho, com perfis locais e sem servidor. |
| Tarifas | Tipo `tarifa`, desmarcado por padrão. |
| Deploy da demo | Estática (GitHub Pages ou Vercel), só com fixtures fictícias. |
