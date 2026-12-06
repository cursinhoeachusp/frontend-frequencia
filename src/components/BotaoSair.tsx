import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRightStartOnRectangleIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/useAuth';

// Nome de quem está logado + botão Sair.
// Usado no Header do painel e na tela /leitor (Frente 3 pode reposicionar à vontade).
export default function BotaoSair() {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();
  const [saindo, setSaindo] = useState(false);

  const aoClicar = async () => {
    setSaindo(true);
    await sair(); // nunca falha: mesmo sem servidor, sai deste navegador
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex items-center gap-3">
      {usuario && <span className="text-sm text-slate-600">{usuario.nome}</span>}
      <button
        type="button"
        onClick={aoClicar}
        disabled={saindo}
        className="flex items-center gap-2 text-slate-600 transition-colors hover:text-slate-900 disabled:opacity-60"
      >
        <ArrowRightStartOnRectangleIcon aria-hidden="true" className="h-5 w-5" />
        <span className="font-medium">{saindo ? 'Saindo...' : 'Sair'}</span>
      </button>
    </div>
  );
}
