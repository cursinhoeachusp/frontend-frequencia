import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Usuario } from '../types';
import {
  buscarUsuarioLogado,
  entrar as entrarNaApi,
  sair as sairNaApi,
} from '../services/api';
import { ApiError } from '../services/erros';
import { aoSessaoExpirar, definirToken } from '../services/http';
import { useToast } from '../components/feedback/useToast';
import { AuthContexto, type AuthApi } from './auth-contexto';

// Onde o token fica guardado no navegador, para recarregar a página não deslogar.
const CHAVE_TOKEN = 'frequencia:token';

// O localStorage pode falhar (aba anônima, armazenamento bloqueado).
// Nesses casos o login funciona, só não sobrevive a recarregar a página.
function lerTokenSalvo(): string | null {
  try {
    return localStorage.getItem(CHAVE_TOKEN);
  } catch {
    return null;
  }
}

function salvarToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(CHAVE_TOKEN, token);
    else localStorage.removeItem(CHAVE_TOKEN);
  } catch {
    // sem armazenamento: segue só em memória
  }
}

// Guarda quem está logado e oferece entrar/sair para o app inteiro.
// Fica em volta do app em main.tsx, dentro do ToastProvider (usa o toast).
export default function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();

  // Lido uma vez só, quando o app abre.
  const [tokenInicial] = useState(lerTokenSalvo);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  // Se havia token salvo, começamos "carregando" até saber de quem ele é.
  // Sem isso, as rotas protegidas mandariam para o login por um instante (a tela "pisca").
  const [carregando, setCarregando] = useState(tokenInicial !== null);

  const limparSessao = useCallback(() => {
    salvarToken(null);
    definirToken(null);
    setUsuario(null);
  }, []);

  // Ao abrir o app: se havia token salvo, pergunta ao backend de quem ele é.
  useEffect(() => {
    if (!tokenInicial) return;
    let ativo = true; // evita atualizar o estado se o componente já saiu da tela
    definirToken(tokenInicial);
    buscarUsuarioLogado()
      .then((dono) => {
        if (ativo) setUsuario(dono);
      })
      .catch((erro: unknown) => {
        if (!ativo) return;
        // Token recusado: apaga. Outro problema (ex.: servidor fora do ar): mantém o token
        // salvo, para a pessoa não perder o login por uma queda passageira, e avisa.
        if (erro instanceof ApiError && erro.codigo === 'NAO_AUTENTICADO') {
          limparSessao();
        } else {
          definirToken(null);
          toast.erro(erro);
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [tokenInicial, limparSessao, toast]);

  // Qualquer chamada que voltar com 401 (token vencido) desloga.
  // As rotas protegidas veem usuario = null e mandam para /login sozinhas.
  useEffect(
    () =>
      aoSessaoExpirar(() => {
        limparSessao();
        toast.aviso('Sua sessão expirou. Entre de novo.');
      }),
    [limparSessao, toast],
  );

  const entrar = useCallback(async (email: string, senha: string) => {
    const resposta = await entrarNaApi(email, senha);
    salvarToken(resposta.token);
    definirToken(resposta.token);
    setUsuario(resposta.usuario);
    return resposta.usuario;
  }, []);

  const sair = useCallback(async () => {
    try {
      await sairNaApi();
    } catch {
      // Mesmo se o servidor falhar, a pessoa sai deste navegador.
    } finally {
      limparSessao();
    }
  }, [limparSessao]);

  const valor = useMemo<AuthApi>(
    () => ({ usuario, carregando, entrar, sair }),
    [usuario, carregando, entrar, sair],
  );

  return <AuthContexto.Provider value={valor}>{children}</AuthContexto.Provider>;
}
