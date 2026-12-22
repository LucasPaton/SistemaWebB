import { useEffect, useState } from 'react';
import { FaSearch } from 'react-icons/fa';
import type { Cliente, Conta, Agencia } from '../types/interfaces';
import { getClientes, getContas, getAgencias } from '../services/api';
import ClienteCard from '../components/ClienteCard';

const POR_PAGINA = 10;

// Lista de clientes com busca, contador e paginação.
const ClientesList = () => {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [contas, setContas] = useState<Conta[]>([]);
  const [agencias, setAgencias] = useState<Agencia[]>([]);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    getClientes().then(setClientes);
    getContas().then(setContas);
    getAgencias().then(setAgencias);
  }, []);

  // Busca por nome ou por CPF/CNPJ (com ou sem pontuação).
  const termo = search.toLowerCase();
  const digitos = search.replace(/\D/g, '');
  const filtered = clientes.filter(
    c => c.nome.toLowerCase().includes(termo) || (digitos !== '' && c.cpfCnpj.includes(digitos)),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / POR_PAGINA));
  const paginated = filtered.slice((currentPage - 1) * POR_PAGINA, currentPage * POR_PAGINA);

  const saldoDe = (cpfCnpj: string): number | null => contas.find(c => c.cpfCnpjCliente === cpfCnpj)?.saldo ?? null;
  const agenciaDe = (codigo: number): string => agencias.find(a => a.codigo === codigo)?.nome ?? 'Agência não encontrada';

  const botao = 'min-w-[2.5rem] rounded-lg border px-4 py-2 text-sm font-medium transition disabled:opacity-40';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clientes</h1>
          <p className="mt-1 text-sm text-slate-500">
            <span className="font-semibold text-slate-900 tabular-nums">{filtered.length}</span>{' '}
            {filtered.length === 1 ? 'cliente encontrado' : 'clientes encontrados'}
          </p>
        </div>
        <label className="flex w-full max-w-md items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 shadow-sm focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100">
          <FaSearch aria-hidden="true" className="text-slate-400" />
          <span className="sr-only">Pesquisar</span>
          <input
            type="search"
            placeholder="Pesquisar por nome ou CPF/CNPJ"
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-transparent py-1 text-slate-900 outline-none placeholder:text-slate-400"
          />
        </label>
      </div>

      <ul className="space-y-4">
        {paginated.map(cliente => (
          <ClienteCard
            key={cliente.id}
            cliente={cliente}
            agencia={agenciaDe(cliente.codigoAgencia)}
            saldo={saldoDe(cliente.cpfCnpj)}
          />
        ))}
      </ul>

      {totalPages > 1 && (
        <nav aria-label="Paginação" className="flex flex-wrap justify-center gap-2 pt-4">
          <button
            onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            aria-label="Página anterior"
            className={`${botao} border-slate-200 bg-white text-slate-700 hover:bg-slate-100`}
          >
            &laquo;
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              aria-current={page === currentPage ? 'page' : undefined}
              className={`${botao} ${
                page === currentPage
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {page}
            </button>
          ))}
          <button
            onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            aria-label="Próxima página"
            className={`${botao} border-slate-200 bg-white text-slate-700 hover:bg-slate-100`}
          >
            &raquo;
          </button>
        </nav>
      )}
    </div>
  );
};

export default ClientesList;
