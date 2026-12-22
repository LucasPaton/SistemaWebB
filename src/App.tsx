import { useEffect, useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import ClientesList from './pages/ClientesList';
import ClienteDetalhes from './pages/ClienteDetalhes';
import { usandoDadosDemo } from './services/api';

function App() {
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    usandoDadosDemo().then(setDemo).catch(() => setDemo(false));
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b-4 border-blue-400 bg-[#172554]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <Link to="/" className="flex items-center gap-2 text-white">
            <img src="/favicon.svg" alt="" className="h-8 w-8" />
            <span className="text-lg font-bold">SistemaWebB</span>
            <span className="hidden text-sm text-[#A3B4D9] sm:inline">· Clientes, contas e agências</span>
          </Link>
          {demo && (
            <span className="rounded-full bg-[#FCD34D] px-4 py-1 text-xs font-semibold text-[#172554]">
              dados de demonstração
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-grow px-6 py-8">
        <Routes>
          <Route path="/" element={<ClientesList />} />
          <Route path="/cliente/:id" element={<ClienteDetalhes />} />
        </Routes>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
        SistemaWebB · projeto acadêmico de front-end com dados fictícios
      </footer>
    </div>
  );
}

export default App;
