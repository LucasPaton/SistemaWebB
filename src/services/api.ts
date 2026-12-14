import type { Cliente, Conta, Agencia } from '../types/interfaces';
import { parseCSV } from '../utils/csvParser';

// 🔧 Função para limpar valores numéricos
const limparNumero = (valor: string): number => {
  if (!valor) return 0;
  return parseFloat(valor.replace(/[^\d.-]/g, '').replace('|', '.'));
};

// Planilha publicada no Google (opcional). Sem ID, ou se a planilha falhar,
// usa os CSVs de demonstração em public/dados/.
const SHEET_ID = import.meta.env.VITE_SHEET_ID as string | undefined;

type Aba = 'clientes' | 'contas' | 'agencias';
type Fonte = { linhas: string[][]; demo: boolean };

const carregarAba = async (aba: Aba): Promise<Fonte> => {
  if (SHEET_ID) {
    try {
      const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${aba}`;
      return { linhas: await parseCSV(url), demo: false };
    } catch (erro) {
      console.warn('Planilha indisponível, usando dados de demonstração.', erro);
    }
  }
  return { linhas: await parseCSV(`/dados/${aba}.csv`), demo: true };
};

// Cada aba é baixada uma vez por sessão.
const cache = new Map<Aba, Promise<Fonte>>();
const lerAba = (aba: Aba): Promise<Fonte> => {
  if (!cache.has(aba)) cache.set(aba, carregarAba(aba));
  return cache.get(aba)!;
};

export const usandoDadosDemo = async (): Promise<boolean> => (await lerAba('clientes')).demo;

export const getClientes = async (): Promise<Cliente[]> => {
  const { linhas } = await lerAba('clientes');
  const clientes: Cliente[] = [];

  for (const colunas of linhas) {
    const cliente: Cliente = {
      id: colunas[0],
      cpfCnpj: colunas[1].replace(/[^\d]/g, ''), // normaliza CPF/CNPJ
      rg: colunas[2] || undefined,
      dataNascimento: new Date(colunas[3]),
      nome: colunas[4],
      nomeSocial: colunas[5] || undefined,
      email: colunas[6],
      endereco: colunas[7],
      rendaAnual: limparNumero(colunas[8]),
      patrimonio: limparNumero(colunas[9]),
      estadoCivil: colunas[10] as Cliente['estadoCivil'],
      codigoAgencia: parseInt(colunas[11], 10),
    };

    clientes.push(cliente);
  }

  return clientes;
};

export const getContas = async (): Promise<Conta[]> => {
  const { linhas } = await lerAba('contas');
  const contas: Conta[] = [];

  for (const colunas of linhas) {
    const conta: Conta = {
      id: colunas[0],
      cpfCnpjCliente: colunas[1].replace(/[^\d]/g, ''), // ✅ normaliza CPF/CNPJ
      tipo: colunas[2] as Conta['tipo'],
      saldo: limparNumero(colunas[3]),
      limiteCredito: limparNumero(colunas[4]),
      creditoDisponivel: limparNumero(colunas[5]),
    };

    contas.push(conta);
  }

  return contas;
};

export const getAgencias = async (): Promise<Agencia[]> => {
  const { linhas } = await lerAba('agencias');
  const agencias: Agencia[] = [];

  for (const colunas of linhas) {
    const agencia: Agencia = {
      id: colunas[0],
      codigo: parseInt(colunas[1], 10),
      nome: colunas[2],
      endereco: colunas[3].replace(/\|/g, ', '),
    };

    agencias.push(agencia);
  }

  return agencias;
};
