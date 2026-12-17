<h1 align="center">Visto</h1>

<p align="center">
  <a href="docs/media/visto-demo.mp4">
    <img src="docs/media/visto-demo.gif" alt="Demonstração do Visto: a fatura impressa que era digitada linha por linha vira uma conferência de uma compra por vez, com &quot;Sim, é minha&quot; e &quot;Não reconheço&quot;, e termina numa planilha pronta para o Excel. Todos os dados são fictícios." width="800">
  </a>
</p>

<p align="center">
  <b>Confira a fatura do cartão linha a linha.</b><br>
  <a href="docs/media/visto-demo.mp4">Ver o vídeo com som</a> · 25 s · 1080p60 · dados fictícios
</p>

Minha mãe imprimia a fatura do cartão todo mês e digitava cada lançamento num Excel, para conferir se reconhecia todas as compras. O Visto faz esse trabalho por ela: lê o arquivo da fatura no próprio navegador, mostra **uma compra de cada vez**, com letra grande e dois botões ("Sim, é minha" e "Não reconheço"), e no fim entrega a planilha pronta, com a conferência anotada.

Nada é enviado para servidor nenhum. O arquivo é lido e processado no navegador, e os dados pessoais que vêm na fatura (nome, CPF, endereço) são descartados na leitura.

## O que ele faz

<p align="center">
  <img src="docs/media/telas.png" alt="À esquerda, o modo Simples mostrando uma compra parcelada com a explicação da parcela. À direita, o modo Completo com a tabela de revisão, sugestões de vínculo e o resumo da exportação." width="900">
</p>

- **Modo Simples**, para quem não é técnico. Uma compra por tela, com a data por extenso, o valor grande e uma explicação quando precisa ("É a parcela 2 de 6. As outras 4 vêm nas próximas faturas."). Dá para parar e continuar depois.
- **"Não reconheço" fica marcado**, e a tela final diz o que fazer com cada compra marcada (por exemplo, ligar para o banco).
- **Planilha para o Excel.** Um CSV com acentos, datas e valores no formato brasileiro, com a coluna de situação de cada linha.
- **Modo Completo**, para quem quer mais. Tabela com todas as linhas, filtros por tipo, sugestão de vínculo com gastos que você já registrou, aviso de compras repetidas entre versões da fatura em aberto, atalhos de teclado e exportação em JSON versionado.
- **Classificação dos lançamentos** em compra, estorno, pagamento, tarifa (IOF, juros, multa, anuidade) e desconhecido.
- **Fatura de exemplo** embutida, para experimentar sem ter um arquivo.

### Bancos suportados

| Banco | Formato | Situação |
| --- | --- | --- |
| Nubank | CSV da fatura | Pronto, validado com arquivo real |
| Nubank | PDF da fatura fechada | Pronto, validado com fatura real |
| Banco do Brasil (Ourocard) | PDF da fatura fechada | Em desenvolvimento ([pesquisa do formato](docs/research/bb-ourocard.md)) |

## Privacidade por construção

- **Sem servidor.** O app é estático. Não há backend, conta, analytics nem chamadas a terceiros em tempo de execução. O pdf.js é servido pelo próprio app.
- **Minimização na leitura.** Cada leitor devolve só as linhas normalizadas. Nome, CPF e outros dados do cabeçalho nunca chegam ao domínio, ao armazenamento nem às exportações, e há testes que garantem isso.
- **CI contra vazamento.** O [`scripts/check-pii.mjs`](scripts/check-pii.mjs) varre os arquivos versionados e faz o CI falhar se encontrar um CPF ou um número de cartão válido. Faturas reais ficam fora do git (`private/`, `*.pdf`, `*.ofx`, `*.xlsx` no `.gitignore`).
- **Só dados fictícios no repositório**, inclusive no vídeo acima.

## Arquitetura

```mermaid
flowchart LR
  F["Arquivo da fatura<br/>(CSV ou PDF)"] --> R["Leitores<br/>src/readers"]
  R -->|"linhas normalizadas,<br/>sem dados pessoais"| D["Domínio puro<br/>src/domain"]
  D --> S["Modo Simples<br/>src/simples"]
  D --> C["Modo Completo<br/>src/completo"]
  S --> X["Planilha CSV"]
  C --> X
  C --> J["JSON v1<br/>(items + links)"]
```

- **Leitores** (`src/readers`): um módulo por formato. Recebem bytes ou texto e devolvem linhas normalizadas ou erros. O texto do PDF é extraído com pdf.js e agrupado por posição na página.
- **Domínio** (`src/domain`): funções TypeScript puras e determinísticas. Dinheiro em centavos inteiros, normalização de descrição e parcelas, IDs estáveis por hash do arquivo e posição da linha, sugestão de vínculos (forte e fraca), decisões de revisão e exportações.
- **Interface** (`src/simples`, `src/completo`): React, com a preferência de modo guardada no `localStorage`.

A especificação completa está em [`docs/SPEC.md`](docs/SPEC.md), e os contratos de dados e as fixtures em [`docs/contracts.md`](docs/contracts.md).

## Stack

| Camada | Tecnologias |
| --- | --- |
| Interface | React 19, Vite 8, TypeScript 7 |
| PDF | pdf.js (`pdfjs-dist`), no navegador |
| Tipografia | Atkinson Hyperlegible Next e Mono, escolhidas pela legibilidade |
| Qualidade | 158 testes com Vitest, oxlint, checagem de tipos e varredura de CPF no GitHub Actions |

## Rodar localmente

Precisa do Node 22 ou mais novo (o CI usa o 24).

```sh
npm install
npm run dev
```

Abra o endereço que aparecer e clique em **"Experimentar com uma fatura de exemplo"**.

| Comando | O que faz |
| --- | --- |
| `npm test` | Roda os testes |
| `npm run typecheck` | Checa os tipos |
| `npm run lint` | Roda o oxlint |
| `npm run check:pii` | Procura CPF ou número de cartão nos arquivos versionados |
| `npm run build` | Gera o site estático em `dist/` |

## Próximos passos

- Leitor do PDF do Banco do Brasil (Ourocard), com parcelas no formato `PARC XX/YY` e cartões adicionais.
- Histórico local por perfil no IndexedDB, com opção de cifrar com senha (Web Crypto) e de apagar tudo do aparelho.
- Demo pública estática, só com dados fictícios.

## Licença

[MIT](LICENSE)
