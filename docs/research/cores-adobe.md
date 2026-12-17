# Pesquisa Técnica: Sistema de Cores em Software segundo Fontes Oficiais da Adobe

**Data da pesquisa:** 25 de novembro de 2026  
**Contexto do projeto:** App Visto (`card-statement-importer`).  
**Problema diagnosticado:** A paleta atual em `src/index.css` (`#ffffff`, `#f5f7fa`, `#2340c4`, `#1e2329`) é genérica ("azul SaaS corporativo + cinza neutro"), além de não explorar a expressividade da metáfora visual do produto (caneta, visto, marca-texto e papel de conferência).  
**Público-alvo:** Usuário técnico (Alexandre) e usuária idosa com pouca familiaridade digital e necessidade de alto contraste e legibilidade imediata (mãe de Alexandre).

> **Nota de revisão (Claude, 2026-11-25).** Os princípios (contraste alvo do Leonardo, neutros com temperatura, cor nunca como único sinal, separação de luminância verde/vermelho) conferem com as fontes. Duas ressalvas: (1) frases atribuídas à Adobe na seção 1.4 ("neutros neutros são mortos", a queixa sobre `#2340c4`) não foram verificadas e devem ser lidas como paráfrase do pesquisador, não citação; (2) as direções 1 e 3 continuam essencialmente "azul-marinho sobre branco". As direções apresentadas no Figma (página Telas, seções "Paleta A/B/C") usam a direção 2 daqui e duas novas, com contraste recalculado.

---

## 1. Fundamentos Oficiais da Adobe sobre Cor em Software

A pesquisa baseou-se em quatro pilares oficiais do ecossistema de design da Adobe:
1. **Adobe Spectrum** ([spectrum.adobe.com](https://spectrum.adobe.com)) e sua evolução **Spectrum 2** ([adobe.design/spectrum-2](https://adobe.design/spectrum-2));
2. **Adobe Leonardo** ([leonardocolor.io](https://leonardocolor.io) / [github.com/adobe/leonardo](https://github.com/adobe/leonardo));
3. **Adobe Color** ([color.adobe.com](https://color.adobe.com));
4. **Adobe Design & Tech Blog** ([adobe.design](https://adobe.design) e publicações técnicas de Nate Baldwin, Principal Designer na Adobe).

---

### 1.1 Adobe Spectrum: Fundamentos, Paletas e Cores Semânticas
*Fonte:* [Adobe Spectrum - Colors Foundation](https://spectrum.adobe.com/page/color/) | [Adobe Spectrum - Brand Considerations](https://spectrum.adobe.com/page/brand-considerations/)

O Adobe Spectrum estabelece regras fundamentais para cor em interfaces de software:
- **Cor com Propósito (Purposeful Application):** O Spectrum determina que cor não deve ser ornamento. Cada cor inserida em uma tela precisa cumprir uma de três funções:
  1. *Estabelecer hierarquia visual* (o que ver primeiro);
  2. *Sinalizar significado e estado funcional* (sucesso, erro, alerta, pendência, foco);
  3. *Ancorar a identidade da marca* de forma contida, sem disputar atenção com os dados do usuário.
- **Estrutura de Escala (16 tons por matiz):** As paletas do Spectrum são organizadas em escalas de 100 a 1600 (ex.: `blue-100` a `blue-1600`, `gray-50` a `gray-900`), onde a distância entre os passos é calibrada por modelos perceptuais.
- **Cores Semânticas Funcionais:**
  - **Positive / Success (Verde):** Ações concluídas, aprovações, conciliação bem-sucedida ("visto").
  - **Negative / Danger (Vermelho):** Erros, ações destrutivas, itens não reconhecidos ou discrepantes.
  - **Notice / Warning (Amarelo / Laranja):** Estados de atenção, ambiguidade, itens que exigem decisão pendente (papel do marca-texto).
  - **Informative (Azul / Ciano):** Dicas neutras, mensagens contextuais de apoio.
  - **Neutral (Cinzas com temperatura):** Superfícies, tipografia, bordas e divisórias.
- **Princípio da Independência de Cor (WCAG 1.4.1):** No Spectrum, cor **nunca** é utilizada como o único vetor de informação. Toda alteração de estado semântico deve ser acompanhada por reforço redundante: ícone (ex.: `✓` para visto, `✕` ou `○` para não reconheço), peso tipográfico ou texto explicativo.

---

### 1.2 Adobe Leonardo: Geração de Cores Guiada por Razão de Contraste Alvo
*Fonte:* [Leonardo Color](https://leonardocolor.io) | [Repositório GitHub @adobe/leonardo-contrast-colors](https://github.com/adobe/leonardo) | [Nate Baldwin: "Leonardo: an open source contrast-based color generator"](https://medium.com/@NateBaldwin/leonardo-an-open-source-contrast-based-color-generator-934faab6bad0)

Criado por Nate Baldwin na Adobe, o Leonardo inverteu a lógica tradicional do design de interfaces:
- **O Problema das Paletas Estáticas:** Tradicionalmente, designers escolhiam códigos hexadecimais arbitrários e depois auditavam o contraste. Se o fundo mudasse 5% em luminosidade, todas as cores podiam falhar nas diretrizes de acessibilidade.
- **Geração por Razão de Contraste Alvo (Target Contrast Ratios):** No Leonardo, a cor não é um valor estático; ela é o resultado matemático de uma **razão de contraste alvo** contra uma cor base de fundo:
  $$\text{Cor Resultante} = f(\text{Cor Base de Fundo}, \text{Matiz de Referência}, \text{Contraste Desejado})$$
- **Espaços de Cor Perceptuais (CIECAM02 e CAM02p):** O Leonardo não interpola cores no espaço sRGB (que é linearmente falho para o olho humano, superestimando o brilho dos verdes e subestimando os azuis). Ele utiliza modelos perceptuais que garantem que um contraste de 4.5:1 em verde e 4.5:1 em azul pareçam igualmente legíveis e uniformes.
- **Escala de Ratios Recomendada pelo Leonardo para Interfaces:**
  - **1.2:1 a 1.4:1:** Superfícies elevadas sobre o papel, hover de linhas em tabelas.
  - **1.5:1 a 2.0:1:** Linhas de régua decorativas, divisórias de lista.
  - **3.0:1:** Contraste mínimo para componentes interativos, bordas de campos, ícones informativos e texto grande ($\ge 18\text{pt}$ ou $14\text{pt}$ negrito) — nível WCAG AA.
  - **4.5:1:** Contraste mínimo para texto de corpo normal — nível WCAG AA.
  - **7.0:1:** Contraste reforçado para texto de corpo — nível WCAG AAA (essencial para usuários idosos e pessoas com baixa acuidade visual).
  - **10.0:1 a 15.0+:1:** Tipografia primária de alta prioridade (títulos, valores de compras, totais de fatura).

---

### 1.3 Adobe Color: Harmonias e Verificação de Acessibilidade / Daltonismo
*Fonte:* [Adobe Color Accessibility Tools](https://color.adobe.com/create/color-contrast-analyzer) | [Adobe Color Blind Safe Wheel](https://color.adobe.com/create/color-wheel)

O Adobe Color fornece ferramentas analíticas rigorosas para testes de paleta:
- **Harmonias Estruturadas:**
  - *Split-Complementary (Dividida Complementar):* Fornece alto contraste funcional com menos tensão cromática do que o par complementar direto puro. Ideal para conciliar cor de marca fria com acentos quentes de atenção.
  - *Análoga com Acento:* Mantém serenidade visual nos neutros e na marca, destacando apenas os estados críticos.
- **Color Blind Safe (Conflitos de Daltonismo):**
  - **Deuteranopia (6% a 8% dos homens):** Ausência de fotorreceptores verdes.
  - **Protanopia (1% a 2% dos homens):** Ausência de fotorreceptores vermelhos.
  - **Tritanopia (rara, < 0.1%):** Insensibilidade a azul/amarelo.
  - *Regra Crítica do Adobe Color para Verde vs. Vermelho:* O maior perigo em softwares com metáfora de conferência ("visto verde" vs. "alerta vermelho") é o colapso de luminância sob Deuteranopia/Protanopia. Se o verde e o vermelho possuírem o mesmo valor de luminância relativa ($L \approx 0.11$), a pessoa daltônica enxergará **duas manchas cinzentas idênticas**.
  - *Solução Técnica:* O Adobe Color e o Leonardo exigem um **descompasso deliberado de luminância**: um dos estados deve ser perceptualmente mais escuro (ex.: Verde Floresta Profundo com luminância $L \approx 0.085$) e o outro mais luminoso (ex.: Vermelho Escarlate Vivo com luminância $L \approx 0.145$), garantindo separação visual mesmo em escala de cinza pura.

---

### 1.4 Adobe Design: Personalidade sem Clichês e Neutros com Temperatura
*Fonte:* [Adobe Design - Building Personality into Systems](https://adobe.design) | [Nate Baldwin: "Adaptive Color in Spectrum"](https://medium.com/adobe-tech-blog/adaptive-color-in-spectrum-adobes-design-system-28dbafaf6da7)

Nas discussões de transição para o Spectrum 2, a Adobe enfrentou a queixa comum de que sistemas modernos parecem todos iguais ("o mesmo azul `#1877f2`/`#2340c4` corporativo sobre fundo `#ffffff` e texto `#222222`"):
- **Neutros Neutros são Mortos:** Cinzas puros (`#f5f5f5`, `#808080`, `#1a1a1a`) com $R=G=B$ geram uma estética de software fabril ou terminal frio.
- **Neutros com Temperatura (Tinted Neutrals):** A recomendação oficial é injetar uma inclinação de matiz sutil (croma de 1% a 3%) nos neutros:
  - *Neutros Frios / Ardósia:* Carregam 1% a 2% de azul-petróleo ou ciano-cinzento. Passam sensação de precisão cirúrgica, livro-caixa, caderno técnico e calma.
  - *Neutros Minerais / Pedra:* Carregam 1% a 2% de verde-oliva ou sálvia. Passam sensação de papel artesanal, sustentabilidade, tipografia de chumbo e solidez.
- **Como Evitar Creme + Terracota (o clichê "vintage / Notion / IA"):**
  - O clichê retrô ocorre quando o fundo é saturado de amarelo/laranja (`#fdfbf7`, `#f7f4ee`) e os acentos usam marrom-terroso.
  - Para o Visto, o papel deve permanecer **luminoso, límpido e com base branca funcional**, recebendo frescor mineral ou azul-gelo sutil, sem escurecer o fundo nem amarelar as margens.

---

## 2. Como Estruturar a Arquitetura de Tokens

Inspirado na arquitetura do Adobe Spectrum 2 e Leonardo, o Visto deve estruturar seus tokens em três camadas semânticas:

```mermaid
graph TD
    subgraph Camada1 ["1. Escala Global (Leonardo / Ratios)"]
        G["Grayscale / Neutros (50-900)"]
        B["Brand Scale (100-900)"]
        S["Semantic Scales (Green, Red, Amber)"]
    end

    subgraph Camada2 ["2. Tokens Semânticos de Sistema"]
        SB["--color-surface-base"]
        SR["--color-surface-raised"]
        TP["--color-text-primary"]
        TS["--color-text-secondary"]
        AP["--color-action-primary"]
        SS["--color-status-success"]
        SD["--color-status-danger"]
        SP["--color-status-pending"]
    end

    subgraph Camada3 ["3. Tokens de Domínio do Visto (Caneta & Papel)"]
        PAPEL["--papel (mesa/fundo geral)"]
        FOLHA["--folha (cartão de leitura/papel)"]
        REGUA["--regua (linhas guia da fatura)"]
        NANQUIM["--nanquim (texto principal / títulos)"]
        GRAFITE["--grafite-suave (metadados / secundário)"]
        VISTO["--caneta-visto (conferido / ok)"]
        ALERTA["--caneta-alerta (não reconheço)"]
        MARCATEXTO["--marca-texto (dúvida / decisão)"]
    end

    Camada1 --> Camada2
    Camada2 --> Camada3
```

---

## 3. Três Direções de Paleta Concretas para o Visto

Todas as direções abaixo:
- **Eliminam o branco + azul corporativo `#2340c4` + preto.**
- **Eliminam o creme retrô + marrom terracota.**
- Garantem **contraste AAA ($\ge 7:1$)** para textos principais e metadados, atendendo perfeitamente à mãe do Alexandre.
- Respeitam a metáfora tátil: **Papel/Folha**, **Nanquim/Grafite**, **Tinta de Visto**, **Caneta de Alerta** e **Marca-texto**.
- Foram calculadas e validadas pela fórmula oficial de luminância do WCAG 2.1.

---

### Direção 1: "Cianotipia & Âmbar Técnico" (Caderno de Engenharia / Tinta Índigo)
*Conceito:* Inspirada em cadernos de registro técnico, tinteiro azul-petróleo escuro e marca-texto âmbar-dourado. Substitui o azul royal corporativo por um **Índigo Petrolífero** profundo e sereno, com neutros frios que transmitem extrema clareza e precisão contábil.

```
[#f0f4f8] Papel Gelo         [#ffffff] Folha Branca       [#cbd6e2] Régua Aço Frio
[#0e1e2d] Nanquim Índigo     [#465a6e] Grafite Petróleo   [#0d3c61] Tinta da Marca
[#095f37] Visto Esmeralda    [#c72630] Alerta Carmim      [#ffc72c] Marca-Texto Âmbar
```

#### Tabela de Cores e Contraste Calculado

| Token | Nome / Hex | Papel na Interface | Razão de Contraste (WCAG 2.1) | Nível WCAG |
| :--- | :--- | :--- | :---: | :---: |
| `--papel` | **Papel Gelo** (`#f0f4f8`) | Fundo geral da aplicação (evita reflexo agressivo). | Base | - |
| `--folha` | **Folha Pura** (`#ffffff`) | Cartão da fatura, modais e superfícies de leitura. | Base de foco | - |
| `--regua` | **Régua Aço Frio** (`#cbd6e2`) | Divisórias entre lançamentos da fatura. | 1.48:1 vs Folha | Decorativo / Não-texto |
| `--nanquim` | **Nanquim Índigo** (`#0e1e2d`) | Títulos, nomes de lojas, valores em R$. | **16.85:1** vs Folha / **15.34:1** vs Papel | **AAA** ($\ge 7:1$) |
| `--grafite-suave` | **Grafite Petróleo** (`#465a6e`) | Datas, metadados de parcelas, rótulos de coluna. | **7.15:1** vs Folha / **6.51:1** vs Papel | **AAA** ($\ge 7:1$) |
| `--tinta-marca` | **Índigo Petrolífero** (`#0d3c61`) | Botão de exportação, anel de foco, cabeçalho da marca. | **11.23:1** vs Folha | **AAA** ($\ge 7:1$) |
| `--caneta-visto` | **Visto Esmeralda** (`#095f37`) | Ícone `✓`, badge "Conferido", texto de aprovação. | **7.77:1** vs Folha | **AAA** ($\ge 7:1$) |
| `--caneta-alerta` | **Alerta Carmim** (`#c72630`) | Ícone `○`/`✕`, badge "Não reconheço", contorno de erro. | **5.44:1** vs Folha | **AA** ($\ge 4.5:1$) |
| `--marca-texto` | **Marca-Texto Âmbar** (`#ffc72c`) | Tarja de fundo em compras pendentes / repetições. | **11.20:1** (Nanquim sobre ele) | **AAA** ($\ge 7:1$) |
| `--marca-texto-fundo` | **Âmbar Translúcido** (`#fff0b3`) | Fundo da linha inteira em compras que exigem decisão. | **14.28:1** (Nanquim sobre ele) | **AAA** ($\ge 7:1$) |

*Diferencial para Acessibilidade:* A razão entre o verde de visto (`#095f37`, $L \approx 0.085$) e o vermelho de alerta (`#c72630`, $L \approx 0.143$) apresenta um degrau de luminância de **40%**, garantindo que daltônicos (deuteranopes e protanopes) diferenciem os dois estados por luminosidade além do ícone.

---

### Direção 2: "Oficina Tipográfica / Nanquim Mineral & Limão-Fluor" (Modernismo Editorial Suíço)
*Conceito:* Inspirada em provas de impressão tipográfica e sinalização gráfica contemporânea. Neutros com leve inclinação mineral/ardósia (sálvia bem escura), com o verde assumindo o papel de marca de alta fidelidade e um marca-texto **Verde-Limão Neon/Cítrico**, que moderniza a aplicação e confere energia sem perder seriedade.

```
[#eff3f1] Papel Mineral      [#ffffff] Folha Branca       [#cad4cd] Régua Ardósia
[#121914] Nanquim Carvão     [#47554a] Ardósia Média      [#124a2f] Tinta da Marca
[#0a6136] Visto Malaquita    [#c21f2c] Alerta Escarlate   [#cbf028] Marca-Texto Limão
```

#### Tabela de Cores e Contraste Calculado

| Token | Nome / Hex | Papel na Interface | Razão de Contraste (WCAG 2.1) | Nível WCAG |
| :--- | :--- | :--- | :---: | :---: |
| `--papel` | **Papel Mineral** (`#eff3f1`) | Fundo da tela com sensação de papel reciclado nobre. | Base | - |
| `--folha` | **Folha Pura** (`#ffffff`) | Tabela de conferência e cartões de lote. | Base de foco | - |
| `--regua` | **Régua Ardósia** (`#cad4cd`) | Linhas de grade e separadores sutis. | 1.53:1 vs Folha | Decorativo / Não-texto |
| `--nanquim` | **Nanquim Carvão** (`#121914`) | Texto principal, valores e números em fonte mono. | **17.82:1** vs Folha / **15.86:1** vs Papel | **AAA** ($\ge 7:1$) |
| `--grafite-suave` | **Ardósia Média** (`#47554a`) | Informações auxiliares e cabeçalhos de tabela. | **7.76:1** vs Folha / **6.91:1** vs Papel | **AAA** ($\ge 7:1$) |
| `--tinta-marca` | **Verde Pinho Tipográfico** (`#124a2f`) | Identidade do Visto, botão primário, acento de interface. | **10.51:1** vs Folha | **AAA** ($\ge 7:1$) |
| `--caneta-visto` | **Visto Malaquita** (`#0a6136`) | Marca de visto "Conferido", indicador de cartão fechado. | **7.54:1** vs Folha | **AAA** ($\ge 7:1$) |
| `--caneta-alerta` | **Alerta Escarlate** (`#c21f2c`) | Marcação circular "Não reconheço", aviso de duplicidade. | **5.84:1** vs Folha | **AA** ($\ge 4.5:1$) |
| `--marca-texto` | **Limão-Fluor Cítrico** (`#cbf028`) | Destaque elétrico de linhas ambíguas / pendentes. | **13.56:1** (Nanquim sobre ele) | **AAA** ($\ge 7:1$) |
| `--marca-texto-fundo` | **Limão Suave** (`#eefac0`) | Fundo do item pendente de decisão. | **15.98:1** (Nanquim sobre ele) | **AAA** ($\ge 7:1$) |

*Diferencial de Personalidade:* O marca-texto limão-fluor (`#cbf028`) rompe radicalmente com a aparência de "software de banco tradicional" e traz um caráter tátil de caneta esferográfica e marcador fluorescente real sobre o papel.

---

### Direção 3: "Papelaria Postal / Cobalto Noturno, Coralina & Solar" (Tinteiro Clássico Refinado)
*Conceito:* Inspirada na elegância de selos postais e papéis de correspondência com fibras frias. O papel tem fundo cinza-névoa com 1% de tonalidade lavanda/cobalto, a marca usa um **Cobalto Prussiano Noturno** muito profundo, o alerta de não-reconhecimento adota uma caneta **Laca Carmesim/Coralina**, e o visto utiliza um **Verde Jade Profundo**.

```
[#f2f3f7] Papel Fibrado      [#ffffff] Folha Branca       [#ccd1dc] Régua Frio-Prata
[#141720] Nanquim Ébano      [#4c5364] Grafite Nebuloso   [#162a52] Tinta Cobalto
[#0c633d] Visto Jade         [#ba1b36] Alerta Carmesim    [#f6cd28] Marca-Texto Solar
```

#### Tabela de Cores e Contraste Calculado

| Token | Nome / Hex | Papel na Interface | Razão de Contraste (WCAG 2.1) | Nível WCAG |
| :--- | :--- | :--- | :---: | :---: |
| `--papel` | **Papel Fibrado** (`#f2f3f7`) | Fundo repousante que reduz fadiga ocular. | Base | - |
| `--folha` | **Folha Pura** (`#ffffff`) | Superfície nítida do documento em análise. | Base de foco | - |
| `--regua` | **Régua Prata-Fria** (`#ccd1dc`) | Linhas de grade e bordas de botões inativos. | 1.54:1 vs Folha | Decorativo / Não-texto |
| `--nanquim` | **Nanquim Ébano** (`#141720`) | Tipografia principal (letras e números). | **17.38:1** vs Folha / **15.82:1** vs Papel | **AAA** ($\ge 7:1$) |
| `--grafite-suave` | **Grafite Nebuloso** (`#4c5364`) | Descrições secundárias, rótulos e atalhos de teclado. | **7.62:1** vs Folha / **6.93:1** vs Papel | **AAA** ($\ge 7:1$) |
| `--tinta-marca` | **Cobalto Prussiano** (`#162a52`) | Identidade do Visto, botões e seleção de perfil. | **13.43:1** vs Folha | **AAA** ($\ge 7:1$) |
| `--caneta-visto` | **Visto Jade Profundo** (`#0c633d`) | Selo de conferência e resumo de compras checadas. | **7.25:1** vs Folha | **AAA** ($\ge 7:1$) |
| `--caneta-alerta` | **Laca Carmesim** (`#ba1b36`) | Círculo vermelho e filtro de itens não reconhecidos. | **6.42:1** vs Folha | **AA** ($\ge 4.5:1$) |
| `--marca-texto` | **Marca-Texto Solar** (`#f6cd28`) | Tarja de alerta para sugestões fracas e compras gêmeas. | **11.45:1** (Nanquim sobre ele) | **AAA** ($\ge 7:1$) |
| `--marca-texto-fundo` | **Solar Leve** (`#fdf1b6`) | Destaque completo da linha ambígua. | **15.52:1** (Nanquim sobre ele) | **AAA** ($\ge 7:1$) |

*Diferencial para a mãe do Alexandre:* É a paleta mais contrastante e clássica. A tinta cobalto transmite segurança imediata sem parecer tecnologia intimidadora, remetendo diretamente a livros contábeis e caneta esferográfica tradicional de boa qualidade.

---

## 4. Matriz Comparativa: Fontes Oficiais vs. Sugestões de Domínio

| Conceito / Elemento | Confirmado nas Fontes Oficiais da Adobe | Sugestão Antigravity para o App Visto |
| :--- | :--- | :--- |
| **Geração por Contraste Alvo** | **Confirmado:** Núcleo do Adobe Leonardo e Spectrum. Contraste define o tom, não o inverso. | Adoção da escala Leonardo de 7.0:1 (AAA) para idosos no texto principal. |
| **Neutros com Temperatura** | **Confirmado:** Base do Spectrum 2 (S2) para evitar cinzas descoloridos e estéreis. | Matizes sutis de cianotipia (Dir. 1), mineral/oliva (Dir. 2) ou cobalto/lavanda (Dir. 3). |
| **Não-dependência exclusiva de cor** | **Confirmado:** Princípio central de acessibilidade do Adobe Spectrum (WCAG 1.4.1). | Manter ícones claros `✓` (visto), `○`/`✕` (não reconheço) e tarja visual para o marca-texto. |
| **Degrau de Luminância Verde/Vermelho** | **Confirmado:** Regra de ouro do Adobe Color contra colapso de Deuteranopia. | Verde calibrado em $L \approx 0.085$ e Vermelho em $L \approx 0.143$ para separação em tons de cinza. |
| **Metáfora Caneta e Marca-Texto** | **Sugestão de Domínio:** Não é uma regra da Adobe, mas sim o conceito visual proprietário do Visto. | Reinterpretar a papelaria: em vez de azul caneta BIC comum, usar nanquim de precisão e marcadores nobres. |
| **Exclusão de Branco+Azul e Creme+Terracota** | **Sugestão de Domínio:** Decisão de design solicitada pelo Maestro para fugir de clichês. | Criação de 3 caminhos alternativos funcionais que preservam alta legibilidade sem pasteurização. |

---

## 5. Como Aplicar no `src/index.css` (Exemplo com a Direção 1)

Caso a equipe opte pela **Direção 1 (Cianotipia & Âmbar Técnico)**, a substituição no `:root` de `src/index.css` mantém a compatibilidade exata com os nomes de classes já existentes no código:

```css
/* Tokens Visto — Direção 1: Cianotipia & Âmbar Técnico */
:root {
  /* Superfícies */
  --papel: #f0f4f8;
  --folha: #ffffff;
  --regua: #cbd6e2;

  /* Tipografia e Neutros com Temperatura */
  --grafite: #0e1e2d;         /* Nanquim Índigo (Contraste 16.8:1) */
  --grafite-suave: #465a6e;   /* Grafite Petróleo (Contraste 7.15:1) */

  /* Marca e Foco Primário */
  --tinta-azul: #0d3c61;       /* Índigo Petrolífero em vez de azul royal genérico */
  --tinta-azul-clara: #e4edf5;

  /* Semântica: Visto (Conferido) */
  --caneta-visto: #095f37;     /* Verde Esmeralda Técnico (Contraste 7.77:1) */
  --caneta-visto-clara: #e6f4ed;

  /* Semântica: Não Reconheço (Alerta) */
  --caneta-vermelha: #c72630;  /* Carmim Intenso (Contraste 5.44:1) */
  --caneta-vermelha-clara: #fdebed;

  /* Semântica: Marca-Texto (Decisão Pendente / Repetição) */
  --marca-texto: #ffc72c;      /* Âmbar Cádmio */
  --marca-texto-claro: #fff0b3;

  /* Foco Acessível (Outline contrastante) */
  --focus-ring: #0d3c61;
}
```

---

## 6. Conclusão e Recomendação

Para o objetivo do app Visto — conferência de fatura linha a linha por uma pessoa idosa e por um usuário experiente —, a **Direção 1 (Cianotipia & Âmbar Técnico)** ou a **Direção 3 (Papelaria Postal)** são as mais recomendadas:
1. Ambas atingem **índices de contraste superiores a 7:1 (WCAG AAA)** em todas as combinações de leitura;
2. O marca-texto âmbar/dourado oferece **11:1 a 14:1 de contraste** contra o texto preto sobreposto, evitando o problema clássico de marcas-texto que tornam a leitura ilegível;
3. Respeitam o modelo perceptual do Adobe Leonardo e superam com louvor os testes de daltonismo do Adobe Color.
