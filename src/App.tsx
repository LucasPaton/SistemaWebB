import { useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import ClientesList from './pages/ClientesList';
import ClienteDetalhes from './pages/ClienteDetalhes';
import { usandoDadosDemo } from './services/api';

function App() {
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    usandoDadosDemo().then(setDemo).catch(() => setDemo(false));
  }, []);

  return (
    <>
      <Routes>
        <Route path="/" element={<ClientesList />} />
        <Route path="/cliente/:id" element={<ClienteDetalhes />} />
      </Routes>
      {demo && (
        <p className="fixed bottom-3 right-3 rounded-full bg-yellow-100 px-3 py-1 text-xs text-yellow-800 shadow">
          dados de demonstração
        </p>
      )}
    </>
  );
}

export default App;
