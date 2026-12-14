# SistemaWebB

Front-end em React para consulta de clientes, contas e agências de um sistema bancário, com dados lidos de uma planilha do Google Sheets ou, sem ela, de CSVs de demonstração versionados no repo.

[![CI](https://github.com/LucasPaton/SistemaWebB/actions/workflows/ci.yml/badge.svg)](https://github.com/LucasPaton/SistemaWebB/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)

**[Demo no ar](https://sistema-web-b.vercel.app)**

## Sobre

Projeto acadêmico de front-end. O problema: apresentar, de forma navegável, os dados de clientes bancários, suas contas e as agências onde estão vinculados. A aplicação busca três abas de uma planilha pública (clientes, contas e agências), ou os CSVs fictícios de `public/dados/` quando a planilha não está configurada ou falha, converte o CSV em objetos tipados e cruza os dados no navegador, sem back-end próprio.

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
    API -->|"fetch CSV (gviz), se VITE_SHEET_ID"| Sheets[("Google Sheets<br/>abas clientes, contas, agencias")]
    API -->|"fallback"| Demo[("public/dados/<br/>clientes.csv, contas.csv, agencias.csv")]
    API --> Tipos["types/interfaces.ts<br/>Cliente, Conta, Agencia"]
```

As duas páginas chamam `services/api.ts`, que baixa cada aba como CSV (uma vez por sessão), divide as linhas com PapaParse, normaliza CPF/CNPJ e valores numéricos e devolve objetos tipados. O vínculo entre as entidades é feito na tela: conta por CPF/CNPJ e agência pelo código.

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
    participant G as Planilha gviz ou public/dados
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

O segundo `useEffect` depende de `cliente`, então conta e agência só são buscadas depois que o cliente existe; as duas requisições saem ao mesmo tempo. Como cada aba fica em cache no módulo, voltar para a lista não baixa nada de novo.

## Detalhes de implementação

- **Fonte de dados com fallback:** se `VITE_SHEET_ID` estiver definido, cada aba é lida pelo endpoint `https://docs.google.com/spreadsheets/d/<ID>/gviz/tq?tqx=out:csv&headers=1&sheet=<aba>` (abas `clientes`, `contas`, `agencias`), que devolve CSV de uma planilha publicada, sem API key. Sem ID, com resposta diferente de 2xx, conteúdo que não é CSV ou erro de rede, a aba é lida de `public/dados/<aba>.csv` e um aviso discreto "dados de demonstração" aparece no canto da tela. Uma função por entidade (`getClientes`, `getContas`, `getAgencias`) faz o mapeamento coluna a coluna, por posição, para a interface tipada.
- **Parsing com PapaParse:** `utils/csvParser.ts` baixa o CSV, valida status e `content-type` e devolve as linhas sem o cabeçalho. Campo vazio (cliente sem RG ou sem nome social) e vírgula dentro de aspas ficam na coluna certa.
- **Normalização para o join:** CPF/CNPJ passa por `replace(/[^\d]/g, '')` nos dois lados (cliente e conta), então máscara diferente entre abas não quebra o vínculo. Valores monetários passam por `limparNumero`, que remove tudo que não é dígito, ponto ou sinal.
- **Uniões literais nos tipos:** `EstadoCivil` e `TipoConta` são uniões de strings; o valor vindo da planilha é convertido com `as`, ou seja, o compilador protege o uso dentro do app, não a entrada.
- **Busca e paginação derivadas do estado:** `filtered` e `paginated` são calculados a cada render a partir de `clientes`, `search` e `currentPage` (10 por página); digitar na busca volta para a página 1. Não há estado duplicado para a lista filtrada.
- **Estados de tela:** a página de detalhes trata três situações (carregando, cliente inexistente, cliente sem conta ou agência vinculada) antes de montar os cards.

## Segurança

- Não há autenticação, back-end nem segredo: a aplicação só lê uma planilha pública. Nenhuma credencial fica no código ou no bundle.
- Os dados são exibidos via JSX, que escapa texto por padrão; não há `dangerouslySetInnerHTML`.
- O workflow de CI roda com `permissions: contents: read`.
- O ID da planilha (`VITE_SHEET_ID`) vai para o bundle, mas não é segredo: a planilha já precisa ser pública para o endpoint gviz responder.
- Os dados de demonstração são fictícios (nomes inventados, e-mails em `example.com`); publicar dados reais de clientes assim seria inadequado, já que qualquer pessoa com o link lê tudo.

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
npm test        # confere os CSVs de demonstração (colunas e vínculos entre abas)
```

Para ler de uma planilha do Google, crie um `.env.local` com `VITE_SHEET_ID=<id da planilha>` (ou defina a variável no projeto da Vercel). A planilha precisa ter as abas `clientes`, `contas` e `agencias` com as mesmas colunas dos CSVs de `public/dados/` e estar compartilhada como "qualquer pessoa com o link pode ver".

O workflow `.github/workflows/ci.yml` roda `npm ci`, `npm run lint`, `npm run build` (que inclui `tsc -b`) e `npm test` em todo push na `main` e em pull requests, com Node 22.

Sem `VITE_SHEET_ID` a aplicação funciona offline com os dados de demonstração.

## Estrutura do projeto

```
src/
  main.tsx          ponto de entrada, BrowserRouter
  App.tsx           definição das rotas e aviso de dados de demonstração
  pages/            ClientesList (busca e paginação), ClienteDetalhes
  services/api.ts   escolha da fonte (planilha ou demo), cache e mapeamento para os tipos
  types/            interfaces Cliente, Conta, Agencia
  utils/            csvParser.ts (download e parsing de CSV com PapaParse)
public/dados/       CSVs fictícios de demonstração
scripts/            checar-dados.mjs (npm test)
vercel.json         rewrite de SPA para index.html
  components/       arquivos reservados para ClienteCard, Pagination e SearchBar (vazios)
```

## Decisões técnicas

- **Google Sheets em vez de API própria:** dispensa servidor e banco e permite editar os dados sem novo deploy. Custo: não há escrita, controle de acesso nem versionamento dos dados da planilha; por isso a demo cai para CSVs versionados quando ela não responde.
- **PapaParse em vez de regex própria:** a primeira versão dividia linhas com uma regex que perdia campos vazios. Custo: uma dependência a mais no bundle, em troca de CSV tratado conforme a RFC (campos vazios, aspas escapadas).
- **Join no navegador em vez de dados já cruzados:** cada aba fica independente e o vínculo é feito por CPF/CNPJ e código da agência. Custo: `find` linear para cada cliente da página, o que é irrelevante com dezenas de linhas e ruim com milhares.
- **Filtro e paginação no cliente:** o volume cabe em memória, então a busca é instantânea e não gera requisições. Custo: tudo é baixado de uma vez na abertura.
- **Tailwind em vez de CSS próprio:** estilos ao lado do markup e animações de entrada escalonadas na lista (`animationDelay` por item). Custo: classes longas no JSX das páginas.

## Limitações conhecidas

- **Decimais em formato brasileiro:** `limparNumero` remove a vírgula, então `1.234,56` vira `1.23456`. Funciona só se a planilha exportar números com ponto decimal.
- **Fallback por aba:** a decisão entre planilha e demo é feita para cada aba; se só uma aba da planilha falhar, ela vem da demo e os vínculos podem não bater. Se até os CSVs locais falharem, a lista fica vazia sem mensagem, e a lista não tem estado de carregamento.
- **Datas e números dependem do formato da planilha:** `dataNascimento` espera `AAAA-MM-DD` e os valores usam ponto decimal; uma planilha em localidade pt-BR que formate essas células como data ou número brasileiro precisa tê-las como texto simples.
- **Testes limitados:** `npm test` confere só os CSVs de demonstração; não há testes de componente.

## Próximos passos

- Exibir estado de carregamento e mensagem de erro na lista.
- Extrair `SearchBar`, `Pagination` e `ClienteCard` para `components/`.

## Autor

Lucas Paton — [LinkedIn](https://www.linkedin.com/in/lucas-paton-120620268) · [GitHub](https://github.com/LucasPaton)
