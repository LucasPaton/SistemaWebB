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

- **Google Sheets como fonte de dados:** dispensa servidor e banco, e permite editar os dados sem novo deploy.
- **Parsing de CSV próprio em `api.ts`:** trata campos entre aspas e normaliza CPF/CNPJ (só dígitos), o que torna a busca e o vínculo conta-cliente independentes de máscara.
- **Tipos explícitos para cada entidade:** `Cliente`, `Conta` e `Agencia` (com `EstadoCivil` e `TipoConta` como uniões literais) deixam o cruzamento de dados checado pelo compilador.
- **Filtro e paginação no cliente:** o volume de dados cabe em memória, então a busca é instantânea e não gera novas requisições.
- **Tailwind em vez de CSS próprio:** estilos ao lado do markup e animações de entrada escalonadas na lista (`animationDelay` por item).

## Próximos passos

- Tratar erros de rede e exibir estado de carregamento na lista.
- Extrair `SearchBar`, `Pagination` e `ClienteCard` para `components/`.
- Evitar buscar as planilhas de novo a cada navegação (cache ou contexto compartilhado).

## Autor

Lucas Paton — [LinkedIn](https://www.linkedin.com/in/lucas-paton-120620268) · [GitHub](https://github.com/LucasPaton)
