# SistemaWebB

Front-end em React para consulta de clientes, contas e agências de um sistema bancário, com dados lidos de uma planilha do Google Sheets.

[![CI](https://github.com/LucasPaton/SistemaWebB/actions/workflows/ci.yml/badge.svg)](https://github.com/LucasPaton/SistemaWebB/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)

**[Demo no ar](https://sistema-web-b.vercel.app)**

## Sobre

Projeto acadêmico de front-end. O problema: apresentar, de forma navegável, os dados de clientes bancários, suas contas e as agências onde estão vinculados. A aplicação busca três abas de uma planilha pública (clientes, contas e agências), converte o CSV em objetos tipados e cruza os dados no navegador, sem back-end próprio.

## Funcionalidades

- Lista de clientes com nome, CPF/CNPJ, e-mail, agência (número e nome) e saldo da conta.
- Busca por nome ou CPF/CNPJ, com contador de resultados.
- Paginação de 10 clientes por página; a busca volta para a primeira página.
- Página de detalhes do cliente (`/cliente/:id`) com dados pessoais, conta (tipo, saldo, limite e crédito disponível) e agência.
- Mensagens para cliente não encontrado, conta não vinculada e agência não encontrada.
- Animações de entrada e efeitos de hover feitos com Tailwind.

## Arquitetura

```mermaid
flowchart TD
    Main["main.tsx<br/>BrowserRouter"] --> App["App.tsx<br/>Routes"]
    App -->|"/"| Lista["ClientesList"]
    App -->|"/cliente/:id"| Detalhes["ClienteDetalhes"]
    Lista --> API["services/api.ts<br/>getClientes, getContas, getAgencias"]
    Detalhes --> API
    API -->|"fetch CSV (gviz)"| Sheets[("Google Sheets<br/>abas clientes, contas, agencias")]
    API --> Tipos["types/interfaces.ts<br/>Cliente, Conta, Agencia"]
```

As duas páginas chamam `services/api.ts`, que baixa cada aba como CSV, divide as linhas respeitando aspas, normaliza CPF/CNPJ e valores numéricos e devolve objetos tipados. O vínculo entre as entidades é feito na tela: conta por CPF/CNPJ e agência pelo código.

## Modelo de dados

Não há banco: as três abas da planilha funcionam como tabelas, e as chaves de ligação são colunas de texto. O diagrama mostra o modelo lógico que `types/interfaces.ts` e as telas assumem.

```mermaid
erDiagram
    AGENCIA ||--o{ CLIENTE : "codigo = codigoAgencia"
    CLIENTE ||--o| CONTA : "cpfCnpj = cpfCnpjCliente"
    AGENCIA {
        string id
        number codigo "chave de ligacao"
        string nome
        string endereco "pipe vira virgula"
    }
    CLIENTE {
        string id "usado na rota /cliente/:id"
        string cpfCnpj "so digitos"
        string rg "opcional"
        Date dataNascimento
        string nome
        string nomeSocial "opcional"
        string email
        string endereco
        number rendaAnual
        number patrimonio
        EstadoCivil estadoCivil "Solteiro, Casado, Viuvo, Divorciado"
        number codigoAgencia
    }
    CONTA {
        string id
        string cpfCnpjCliente "so digitos"
        TipoConta tipo "corrente ou poupanca"
        number saldo
        number limiteCredito
        number creditoDisponivel
    }
```

A cardinalidade cliente-conta é "zero ou uma" na prática: as telas usam `Array.find`, então se houver mais de uma conta para o mesmo CPF/CNPJ só a primeira aparece.

## Fluxo principal: detalhes do cliente

```mermaid
sequenceDiagram
    actor U as Usuario
    participant D as ClienteDetalhes
    participant A as services/api.ts
    participant G as Google Sheets gviz
    U->>D: abre /cliente/:id
    D->>A: getClientes
    A->>G: GET aba clientes como CSV
    G-->>A: texto CSV
    A-->>D: Cliente[] tipado e normalizado
    alt id nao existe
        D-->>U: "Cliente nao encontrado"
    else cliente encontrado
        D->>A: getContas e getAgencias em paralelo
        A->>G: GET abas contas e agencias
        G-->>A: CSV
        A-->>D: Conta[] e Agencia[]
        D->>D: find por cpfCnpj e por codigoAgencia
        D-->>U: cards de cliente, conta e agencia
    end
```

O segundo `useEffect` depende de `cliente`, então conta e agência só são buscadas depois que o cliente existe; as duas requisições saem ao mesmo tempo.

## Detalhes de implementação

- **Leitura da planilha sem API key:** cada aba é lida pelo endpoint `gviz/tq?tqx=out:csv&sheet=<aba>`, que devolve CSV de uma planilha publicada. Uma função por entidade (`getClientes`, `getContas`, `getAgencias`) faz o mapeamento coluna a coluna para a interface tipada.
- **Divisão de linha com aspas:** o coração do parsing é uma regex que aceita campo entre aspas (com vírgula dentro) ou campo simples:

  ```ts
  const splitCsvLinha = (linha: string): string[] => {
    const regex = /(?:"([^"]*)")|([^,]+)/g;
    const resultado: string[] = [];
    let match;
    while ((match = regex.exec(linha)) !== null) {
      const valor = match[1] ?? match[2];
      resultado.push(valor ? valor.trim() : '');
    }
    return resultado;
  };
  ```

- **Normalização para o join:** CPF/CNPJ passa por `replace(/[^\d]/g, '')` nos dois lados (cliente e conta), então máscara diferente entre abas não quebra o vínculo. Valores monetários passam por `limparNumero`, que remove tudo que não é dígito, ponto ou sinal.
- **Uniões literais nos tipos:** `EstadoCivil` e `TipoConta` são uniões de strings; o valor vindo da planilha é convertido com `as`, ou seja, o compilador protege o uso dentro do app, não a entrada.
- **Busca e paginação derivadas do estado:** `filtered` e `paginated` são calculados a cada render a partir de `clientes`, `search` e `currentPage` (10 por página); digitar na busca volta para a página 1. Não há estado duplicado para a lista filtrada.
- **Estados de tela:** a página de detalhes trata três situações (carregando, cliente inexistente, cliente sem conta ou agência vinculada) antes de montar os cards.

## Segurança

- Não há autenticação, back-end nem segredo: a aplicação só lê uma planilha pública. Nenhuma credencial fica no código ou no bundle.
- Os dados são exibidos via JSX, que escapa texto por padrão; não há `dangerouslySetInnerHTML`.
- O workflow de CI roda com `permissions: contents: read`.
- Os dados da planilha são fictícios; publicar dados reais de clientes assim seria inadequado, já que qualquer pessoa com o link lê tudo.

## Stack

| Camada | Tecnologia |
|---|---|
| Interface | React 19, React Router 7, react-icons |
| Linguagem | TypeScript 5.8 |
| Estilo | Tailwind CSS 3 (PostCSS, Autoprefixer) |
| Build | Vite 7 |
| Qualidade | ESLint 9 com typescript-eslint |
| Dados | Google Sheets (CSV via endpoint gviz) |
| Hospedagem | Vercel |

## Como rodar

Pré-requisitos: Node.js 20 ou superior e npm.

```bash
npm ci          # instala as dependências
npm run dev     # servidor de desenvolvimento (http://localhost:5173)
npm run build   # verificação de tipos + build de produção em dist/
npm run preview # serve o build gerado
npm run lint    # ESLint
```

O workflow `.github/workflows/ci.yml` roda `npm ci`, `npm run lint` e `npm run build` (que inclui `tsc -b`) em todo push na `main` e em pull requests, com Node 22.

A aplicação precisa de internet, pois lê a planilha diretamente do Google Sheets.

## Estrutura do projeto

```
src/
  main.tsx          ponto de entrada, BrowserRouter
  App.tsx           definição das rotas
  pages/            ClientesList (busca e paginação), ClienteDetalhes
  services/api.ts   leitura e parsing do CSV da planilha
  types/            interfaces Cliente, Conta, Agencia
  utils/            csvParser.ts (helper com PapaParse, ainda não usado pelas telas)
  components/       arquivos reservados para ClienteCard, Pagination e SearchBar (vazios)
```

## Decisões técnicas

- **Google Sheets em vez de API própria:** dispensa servidor e banco e permite editar os dados sem novo deploy. Custo: a aplicação depende da planilha continuar publicada e não há escrita, controle de acesso nem versionamento dos dados.
- **Parsing de CSV próprio em vez do PapaParse:** a regex resolve o caso de campos entre aspas com poucas linhas e sem dependência no caminho principal. Custo: não trata campos vazios nem aspas escapadas (ver limitações); `utils/csvParser.ts` com PapaParse já existe como alternativa, mas não está ligado às telas.
- **Join no navegador em vez de dados já cruzados:** cada aba fica independente e o vínculo é feito por CPF/CNPJ e código da agência. Custo: `find` linear para cada cliente da página, o que é irrelevante com dezenas de linhas e ruim com milhares.
- **Filtro e paginação no cliente:** o volume cabe em memória, então a busca é instantânea e não gera requisições. Custo: tudo é baixado de uma vez na abertura.
- **Tailwind em vez de CSS próprio:** estilos ao lado do markup e animações de entrada escalonadas na lista (`animationDelay` por item). Custo: classes longas no JSX das páginas.

## Limitações conhecidas

- **Planilha de origem fora do ar:** em dezembro de 2026 o endpoint da planilha responde HTTP 410 (Gone). A demo abre, mas a lista fica vazia até a planilha ser republicada e o ID atualizado em `services/api.ts`.
- **Campo vazio desloca colunas:** a regex `([^,]+)` não casa campo vazio, então uma linha como `1,123,,2000-01-01` vira 3 colunas em vez de 4. Como `rg` e `nomeSocial` são opcionais, um cliente sem RG teria os campos seguintes lidos na posição errada.
- **Decimais em formato brasileiro:** `limparNumero` remove a vírgula, então `1.234,56` vira `1.23456`. Funciona só se a planilha exportar números com ponto decimal.
- **Sem tratamento de erro de rede:** os `fetch` não verificam `response.ok` nem têm `catch`; uma falha deixa a lista vazia sem mensagem. A lista também não tem estado de carregamento.
- **Rota direta dá 404 na Vercel:** não há `vercel.json` com rewrite para SPA, então abrir ou recarregar `/cliente/:id` direto no navegador retorna 404; navegar a partir da lista funciona.
- **Busca repetida:** cada navegação entre lista e detalhes baixa as planilhas de novo.
- **Sem testes automatizados:** o CI cobre lint e verificação de tipos, não comportamento.

## Próximos passos

- Republicar a planilha (ou mover os dados para um JSON versionado no repo) para a demo voltar a ter dados.
- Trocar `splitCsvLinha` pelo `parseCSV` com PapaParse, que já trata campos vazios e aspas escapadas.
- Tratar erros de rede e exibir estado de carregamento na lista.
- Adicionar `vercel.json` com rewrite para `index.html`.
- Extrair `SearchBar`, `Pagination` e `ClienteCard` para `components/`.
- Evitar buscar as planilhas de novo a cada navegação (cache ou contexto compartilhado).

## Autor

Lucas Paton — [LinkedIn](https://www.linkedin.com/in/lucas-paton-120620268) · [GitHub](https://github.com/LucasPaton)
