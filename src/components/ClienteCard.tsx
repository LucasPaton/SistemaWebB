import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { FaUser } from 'react-icons/fa';
import type { Cliente } from '../types/interfaces';
import { brl, documento } from '../utils/formatar';

type Props = { cliente: Cliente; agencia: string; saldo: number | null };

// Rótulo pequeno e claro, valor em destaque.
export const Campo = ({ rotulo, children, largo = false }: { rotulo: string; children: ReactNode; largo?: boolean }) => (
  <div className={largo ? 'col-span-full' : 'min-w-0'}>
    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{rotulo}</dt>
    <dd className={`mt-1 font-medium text-slate-900 ${largo ? '' : 'truncate'}`}>{children}</dd>
  </div>
);

const ClienteCard = ({ cliente, agencia, saldo }: Props) => (
  <li className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md">
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-700">
          <FaUser aria-hidden="true" className="h-4 w-4" />
        </span>
        <h2 className="text-lg font-semibold text-slate-900">{cliente.nome}</h2>
      </div>
      <Link
        to={`/cliente/${cliente.id}`}
        className="shrink-0 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
      >
        Ver detalhes
      </Link>
    </div>
    <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1.5fr_1.3fr_1fr]">
      <Campo rotulo="CPF/CNPJ">{documento(cliente.cpfCnpj)}</Campo>
      <Campo rotulo="E-mail">{cliente.email}</Campo>
      <Campo rotulo="Agência">
        {cliente.codigoAgencia} · {agencia}
      </Campo>
      <Campo rotulo="Saldo">
        {saldo === null ? <span className="text-slate-500">sem conta</span> : <span className="tabular-nums">{brl(saldo)}</span>}
      </Campo>
    </dl>
  </li>
);

export default ClienteCard;
