import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Leitor from './pages/Leitor';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import RotaProtegida from './components/RotaProtegida';
import { useAuth } from './contexts/useAuth';
import { PAGINA_INICIAL } from './contexts/auth-contexto';

// "/" leva para a página do perfil de quem entrou.
// (Só é usada dentro de RotaProtegida, então aqui sempre há usuário.)
function PaginaDoPerfil() {
  const { usuario } = useAuth();
  return <Navigate to={usuario ? PAGINA_INICIAL[usuario.perfil] : '/login'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={<RotaProtegida><PaginaDoPerfil /></RotaProtegida>} />

        {/* painel: só coordenação */}
        <Route
          path="/dashboard"
          element={<RotaProtegida perfis={['coordenacao']}><Dashboard /></RotaProtegida>}
        />

        {/* coleta de presença: coordenação e balcão */}
        <Route
          path="/leitor"
          element={<RotaProtegida perfis={['coordenacao', 'balcao']}><Leitor /></RotaProtegida>}
        />

        {/* endereço que não existe: volta para o início */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
