# Detalhes técnicos

Complemento do [README](../README.md).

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

- **Fonte de dados com fallback:** se `VITE_SHEET_ID` estiver definido, cada aba é lida pelo endpoint `https://docs.google.com/spreadsheets/d/<ID>/gviz/tq?tqx=out:csv&headers=1&sheet=<aba>` (abas `clientes`, `contas`, `agencias`), que devolve CSV de uma planilha publicada, sem API key. Sem ID, com resposta diferente de 2xx, conteúdo que não é CSV ou erro de rede, a aba é lida de `public/dados/<aba>.csv` e um selo "dados de demonstração" aparece no cabeçalho. Uma função por entidade (`getClientes`, `getContas`, `getAgencias`) faz o mapeamento coluna a coluna, por posição, para a interface tipada.
- **Parsing com PapaParse:** `utils/csvParser.ts` baixa o CSV, valida status e `content-type` e devolve as linhas sem o cabeçalho. Campo vazio (cliente sem RG ou sem nome social) e vírgula dentro de aspas ficam na coluna certa.
- **Normalização para o join:** CPF/CNPJ passa por `replace(/[^\d]/g, '')` nos dois lados (cliente e conta), então máscara diferente entre abas não quebra o vínculo. Valores monetários passam por `limparNumero`, que remove tudo que não é dígito, ponto ou sinal.
- **Uniões literais nos tipos:** `EstadoCivil` e `TipoConta` são uniões de strings; o valor vindo da planilha é convertido com `as`, ou seja, o compilador protege o uso dentro do app, não a entrada.
- **Busca e paginação derivadas do estado:** `filtered` e `paginated` são calculados a cada render a partir de `clientes`, `search` e `currentPage` (10 por página); digitar na busca volta para a página 1. Não há estado duplicado para a lista filtrada.
- **Estados de tela:** a página de detalhes trata três situações (carregando, cliente inexistente, cliente sem conta ou agência vinculada) antes de montar as seções.

## Segurança

- Não há autenticação, back-end nem segredo: a aplicação só lê uma planilha pública. Nenhuma credencial fica no código ou no bundle.
- Os dados são exibidos via JSX, que escapa texto por padrão; não há `dangerouslySetInnerHTML`.
- O workflow de CI roda com `permissions: contents: read`.
- O ID da planilha (`VITE_SHEET_ID`) vai para o bundle, mas não é segredo: a planilha já precisa ser pública para o endpoint gviz responder.
- Os dados de demonstração são fictícios (nomes inventados, e-mails em `example.com`); publicar dados reais de clientes assim seria inadequado, já que qualquer pessoa com o link lê tudo.

## Estrutura do projeto

```
src/
  main.tsx          ponto de entrada, BrowserRouter
  App.tsx           cabeçalho, rotas e aviso de dados de demonstração
  pages/            ClientesList (busca e paginação), ClienteDetalhes
  services/api.ts   escolha da fonte (planilha ou demo), cache e mapeamento para os tipos
  types/            interfaces Cliente, Conta, Agencia
  components/       ClienteCard (card da lista e campo rótulo/valor)
  utils/            csvParser.ts (PapaParse) e formatar.ts (moeda, CPF/CNPJ, data)
public/dados/       CSVs fictícios de demonstração
scripts/            checar-dados.mjs (npm test)
vercel.json         rewrite de SPA para index.html
```
