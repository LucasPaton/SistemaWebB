<p align="center"><img src="docs/banner.svg" width="100%" alt="SistemaWebB: consulta de clientes e contas bancárias em React"></p>

<p align="center">
  <a href="https://github.com/LucasPaton/SistemaWebB/actions/workflows/ci.yml"><img src="https://github.com/LucasPaton/SistemaWebB/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/React_19-172554?style=flat-square&logo=react&logoColor=60A5FA" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-172554?style=flat-square&logo=typescript&logoColor=60A5FA" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS-172554?style=flat-square&logo=tailwindcss&logoColor=60A5FA" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Vercel-172554?style=flat-square&logo=vercel&logoColor=60A5FA" alt="Vercel">
</p>

**Clientes, contas e agências de um banco fictício navegáveis no navegador, sem back-end próprio.**
Os dados vêm de uma planilha do Google Sheets (ou de CSVs de demonstração no repositório), são tipados em TypeScript e cruzados na tela por CPF/CNPJ e código da agência.

**[Demo no ar](https://sistema-web-b.vercel.app) · [Arquitetura](#arquitetura) · [Como rodar](#como-rodar)**

![Lista de clientes com busca, CPF formatado, agência e saldo em reais](docs/lista.png)

## Visão geral

Projeto acadêmico de front-end. O problema: apresentar, de forma navegável, os dados de clientes bancários, suas contas e as agências onde estão vinculados. A aplicação busca três abas de uma planilha pública (clientes, contas e agências), ou os CSVs fictícios de `public/dados/` quando a planilha não está configurada ou falha, converte o CSV em objetos tipados e cruza os dados no navegador, sem back-end próprio.

- Lista de clientes com nome, CPF/CNPJ, e-mail, agência (número e nome) e saldo da conta.
- Busca por nome ou CPF/CNPJ, com contador de resultados.
- Paginação de 10 clientes por página; a busca volta para a primeira página.
- Página de detalhes do cliente (`/cliente/:id`) com dados pessoais, conta (tipo, saldo, limite e crédito disponível) e agência.
- Mensagens para cliente não encontrado, conta não vinculada e agência não encontrada.
- Valores em reais e CPF/CNPJ formatados em pt-BR (`Intl.NumberFormat` e máscara própria).

![Detalhes do cliente com dados pessoais, conta e agência](docs/detalhes.png)

## O que o projeto demonstra

- **React com TypeScript de ponta a ponta**: CSV vira objetos tipados (`Cliente`, `Conta`, `Agencia`) antes de chegar à tela.
- **Fonte de dados com plano B**: planilha publicada no Google Sheets ou CSVs versionados, com aviso de "dados de demonstração".
- **Join no navegador** por chaves normalizadas, com estados de tela para cliente inexistente e conta não vinculada.
- **Hierarquia visual clara**: rótulo pequeno, valor em destaque, moeda e documento no padrão brasileiro.
- **Deploy contínuo** na Vercel, com rewrite de SPA e CI de lint, tipos, build e checagem dos dados.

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

### Modelo de dados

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

### Stack

| Camada | Tecnologia |
|---|---|
| Interface | React 19, React Router 7, react-icons |
| Linguagem | TypeScript 5.8 |
| Estilo | Tailwind CSS 3 (PostCSS, Autoprefixer) |
| Build | Vite 7 |
| Qualidade | ESLint 9 com typescript-eslint |
| Dados | Google Sheets (CSV via endpoint gviz) |
| Hospedagem | Vercel |

Fluxo da tela de detalhes, detalhes de implementação, segurança e estrutura de pastas: [docs/detalhes-tecnicos.md](docs/detalhes-tecnicos.md).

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


Sem `VITE_SHEET_ID` a aplicação funciona offline com os dados de demonstração.

## Testes e CI

`npm test` (`scripts/checar-dados.mjs`) confere os CSVs de demonstração (colunas, ids únicos e vínculos entre abas) e a formatação exibida na tela (moeda em reais e máscara de CPF/CNPJ).

O workflow `.github/workflows/ci.yml` roda `npm ci`, `npm run lint`, `npm run build` (que inclui `tsc -b`) e `npm test` em todo push na `main` e em pull requests, com Node 22.


## Decisões técnicas

- **Google Sheets em vez de API própria:** dispensa servidor e banco e permite editar os dados sem novo deploy. Custo: não há escrita, controle de acesso nem versionamento dos dados da planilha; por isso a demo cai para CSVs versionados quando ela não responde.
- **PapaParse em vez de regex própria:** a primeira versão dividia linhas com uma regex que perdia campos vazios. Custo: uma dependência a mais no bundle, em troca de CSV tratado conforme a RFC (campos vazios, aspas escapadas).
- **Join no navegador em vez de dados já cruzados:** cada aba fica independente e o vínculo é feito por CPF/CNPJ e código da agência. Custo: `find` linear para cada cliente da página, o que é irrelevante com dezenas de linhas e ruim com milhares.
- **Filtro e paginação no cliente:** o volume cabe em memória, então a busca é instantânea e não gera requisições. Custo: tudo é baixado de uma vez na abertura.
- **Tailwind em vez de CSS próprio:** estilos ao lado do markup e escala de espaçamento e cores pronta. Custo: classes longas no JSX das páginas.

## Limitações e próximos passos

- **Decimais em formato brasileiro:** `limparNumero` remove a vírgula, então `1.234,56` vira `1.23456`. Funciona só se a planilha exportar números com ponto decimal.
- **Fallback por aba:** a decisão entre planilha e demo é feita para cada aba; se só uma aba da planilha falhar, ela vem da demo e os vínculos podem não bater. Se até os CSVs locais falharem, a lista fica vazia sem mensagem, e a lista não tem estado de carregamento.
- **Datas e números dependem do formato da planilha:** `dataNascimento` espera `AAAA-MM-DD` e os valores usam ponto decimal; uma planilha em localidade pt-BR que formate essas células como data ou número brasileiro precisa tê-las como texto simples.
- **Testes limitados:** `npm test` confere só os CSVs de demonstração; não há testes de componente.

Próximos passos:

- Exibir estado de carregamento e mensagem de erro na lista.
- Testes de componente (Vitest + Testing Library) para busca e paginação.

## Autor

Lucas Paton — [LinkedIn](https://www.linkedin.com/in/lucas-paton-120620268) · [GitHub](https://github.com/LucasPaton)
