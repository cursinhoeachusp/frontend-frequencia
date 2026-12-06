import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { Perfil } from '../types';
import { useAuth } from '../contexts/useAuth';
import { PAGINA_INICIAL } from '../contexts/auth-contexto';
import Carregando from './feedback/Carregando';

interface RotaProtegidaProps {
  // Quais perfis podem ver a página. Sem isso, basta estar logado.
  perfis?: Perfil[];
  children: ReactNode;
}

// Envolve uma página que exige login. Uso no App.tsx:
//   <RotaProtegida perfis={['coordenacao']}><Dashboard /></RotaProtegida>
export default function RotaProtegida({ perfis, children }: RotaProtegidaProps) {
  const { usuario, carregando } = useAuth();

  // Ainda conferindo o login salvo: sem esperar, a pessoa seria mandada
  // para o login por um instante antes de abrir a página ("pisca").
  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Carregando texto="Conferindo login..." />
      </div>
    );
  }

  // Ninguém entrou: vai para o login. "replace" evita que o botão Voltar
  // traga a pessoa de volta para a página bloqueada.
  if (!usuario) return <Navigate to="/login" replace />;

  // Entrou, mas o perfil não pode ver esta página: vai para a página do próprio perfil.
  if (perfis && !perfis.includes(usuario.perfil)) {
    return <Navigate to={PAGINA_INICIAL[usuario.perfil]} replace />;
  }

  return children;
}
