import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Cliente, Conta, Agencia } from '../types/interfaces';
import { getClientes, getContas, getAgencias } from '../services/api';
import { FaUser } from 'react-icons/fa';
import { Campo } from '../components/ClienteCard';
import { brl, data, documento } from '../utils/formatar';

const ClienteDetalhes = () => {
  /**
   * Bloco de inicialização de hooks e estado.
   * - `useParams`: Captura o 'id' do cliente diretamente da URL.
   * - `useState`: Gerencia os dados do cliente, conta e agência, além de controlar os estados de carregamento e erro.
   */
  const { id } = useParams();
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [conta, setConta] = useState<Conta | null>(null);
  const [agencia, setAgencia] = useState<Agencia | null>(null);
  const [erro, setErro] = useState(false);

  /**
   * Efeito para buscar os dados principais do cliente.
   * É acionado sempre que o 'id' da URL muda. Ele busca a lista de clientes,
   * encontra o correspondente e atualiza o estado 'cliente' ou o estado 'erro'.
   */
  useEffect(() => {
    getClientes().then(clientes => {
      const encontrado = clientes.find(c => c.id === id);
      if (!encontrado) {
        setErro(true);
      } else {
        setCliente(encontrado);
      }
    });
  }, [id]);

  /**
   * Efeito para buscar dados secundários (conta e agência) que dependem do cliente.
   * É acionado somente após o estado 'cliente' ser preenchido com sucesso.
   * Ele busca as listas de contas e agências para encontrar os dados vinculados ao cliente.
   */
  useEffect(() => {
    if (!cliente) return;
    getContas().then(contas => {
      const vinculo = contas.find(c => c.cpfCnpjCliente === cliente.cpfCnpj);
      setConta(vinculo || null);
    });
    getAgencias().then(agencias => {
      const ag = agencias.find(a => a.codigo === cliente.codigoAgencia);
      setAgencia(ag || null);
    });
  }, [cliente]);

  /**
   * Bloco de renderização condicional para estados de erro e carregamento.
   * Interrompe a renderização do componente principal para exibir mensagens
   * apropriadas enquanto os dados não estão prontos ou se um erro ocorreu.
   */
  if (erro) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
        Cliente não encontrado.{' '}
        <Link to="/" className="font-medium underline">Voltar para a lista</Link>
      </div>
    );
  }
  if (!cliente) {
    return <p className="text-slate-500">Carregando dados…</p>;
  }

  // Dados prontos para a tela: rótulo pequeno, valor em destaque.
  const dadosCliente: { label: string; value: string; largo?: boolean }[] = [
    ...(cliente.nomeSocial ? [{ label: 'Nome social', value: cliente.nomeSocial }] : []),
    { label: 'CPF/CNPJ', value: documento(cliente.cpfCnpj) },
    ...(cliente.rg ? [{ label: 'RG', value: cliente.rg }] : []),
    { label: 'E-mail', value: cliente.email },
    { label: 'Nascimento', value: data(cliente.dataNascimento) },
    { label: 'Estado civil', value: cliente.estadoCivil },
    { label: 'Renda anual', value: brl(cliente.rendaAnual) },
    { label: 'Patrimônio', value: brl(cliente.patrimonio) },
    { label: 'Endereço', value: cliente.endereco, largo: true },
  ];
  const dadosConta: { label: string; value: string }[] = conta
    ? [
        { label: 'Tipo', value: conta.tipo === 'poupanca' ? 'Poupança' : 'Corrente' },
        { label: 'Limite de crédito', value: brl(conta.limiteCredito) },
        { label: 'Crédito disponível', value: brl(conta.creditoDisponivel) },
      ]
    : [];
  const dadosAgencia: { label: string; value: string }[] = agencia
    ? [
        { label: 'Número', value: String(agencia.codigo) },
        { label: 'Nome', value: agencia.nome },
        { label: 'Endereço', value: agencia.endereco },
      ]
    : [];

  const cartao = 'rounded-xl border border-slate-200 bg-white p-6 shadow-sm';
  const titulo = 'mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500';

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900">
        <span aria-hidden="true">&larr;</span> Voltar para a lista de clientes
      </Link>

      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700">
          <FaUser aria-hidden="true" className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{cliente.nome}</h1>
          <p className="text-sm text-slate-500">Cliente nº {cliente.id}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className={`${cartao} lg:col-span-2`}>
          <h2 className={titulo}>Dados do cliente</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            {dadosCliente.map(item => (
              <Campo key={item.label} rotulo={item.label} largo={item.largo}>{item.value}</Campo>
            ))}
          </dl>
        </section>

        <section className={cartao}>
          <h2 className={titulo}>Conta</h2>
          {conta ? (
            <>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Saldo</p>
              <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{brl(conta.saldo)}</p>
              <dl className="mt-6 grid gap-4 border-t border-slate-200 pt-4">
                {dadosConta.map(item => (
                  <Campo key={item.label} rotulo={item.label}>{item.value}</Campo>
                ))}
              </dl>
            </>
          ) : (
            <p className="text-amber-700">Conta não vinculada a este cliente.</p>
          )}
        </section>
      </div>

      <section className={cartao}>
        <h2 className={titulo}>Agência</h2>
        {agencia ? (
          <dl className="grid gap-4 sm:grid-cols-3">
            {dadosAgencia.map(item => (
              <Campo key={item.label} rotulo={item.label}>{item.value}</Campo>
            ))}
          </dl>
        ) : (
          <p className="text-amber-700">Agência não encontrada.</p>
        )}
      </section>
    </div>
  );
};

export default ClienteDetalhes;
