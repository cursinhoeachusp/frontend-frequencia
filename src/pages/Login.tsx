import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import logoCpe from '../assets/logo_cpe.png';
import Carregando from '../components/feedback/Carregando';
import { useAuth } from '../contexts/useAuth';
import { PAGINA_INICIAL } from '../contexts/auth-contexto';
import { USANDO_MOCK } from '../services/api';
import { mensagemDeErro } from '../services/erros';

export default function Login() {
  const { usuario, carregando, entrar } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<unknown>(null);

  // Ainda conferindo um login salvo: espera, para não mostrar o formulário à toa.
  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Carregando texto="Conferindo login..." />
      </div>
    );
  }

  // Já está logado (ou acabou de entrar): vai para a página do perfil.
  if (usuario) return <Navigate to={PAGINA_INICIAL[usuario.perfil]} replace />;

  // <form onSubmit> faz o Enter também enviar.
  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault(); // impede o navegador de recarregar a página
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email, senha);
      // Não precisa navegar aqui: com o usuário definido, o "if (usuario)" acima redireciona.
    } catch (e) {
      setErro(e);
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 font-sans text-slate-800">
      <div className="w-full max-w-sm rounded-xl border border-slate-100 bg-white p-8 shadow-sm">
        <img src={logoCpe} className="mx-auto mb-6 w-[140px]" alt="Logo Cursinho Popular EACH" />
        <h1 className="text-center text-xl font-bold text-slate-900">Sistema de coleta de frequência</h1>
        <p className="mb-6 text-center text-sm text-slate-500">Cursinho Popular EACH - USP</p>

        <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
          <label className="flex flex-col gap-1 text-sm font-medium">
            E-mail
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-md border border-slate-300 px-3 py-2 font-normal focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium">
            Senha
            <input
              type="password"
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="rounded-md border border-slate-300 px-3 py-2 font-normal focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
            />
          </label>

          <button
            type="submit"
            disabled={enviando}
            className="mt-2 flex items-center justify-center gap-2 rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {enviando ? <Carregando variante="inline" texto="Entrando..." /> : 'Entrar'}
          </button>

          {erro !== null && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {mensagemDeErro(erro)}
            </p>
          )}
        </form>

        {/* Ajuda só no modo de dados de mentira; some quando usar o backend de verdade. */}
        {USANDO_MOCK && (
          <p className="mt-6 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Modo de teste: entre com <strong>coordenacao@teste.com</strong> ou <strong>balcao@teste.com</strong>,
            senha <strong>123456</strong>.
          </p>
        )}
      </div>
    </div>
  );
}
