import { createContext } from 'react';
import type { Perfil, Usuario } from '../types';

export interface AuthApi {
  // Quem está logado (null = ninguém).
  usuario: Usuario | null;
  // true enquanto confere se já havia um login salvo (ao abrir o app).
  carregando: boolean;
  // Lança ApiError se der errado (ex.: CREDENCIAIS_INVALIDAS).
  entrar: (email: string, senha: string) => Promise<Usuario>;
  sair: () => Promise<void>;
}

// Página para onde cada perfil vai depois de entrar (e quando tenta abrir
// uma página que o perfil não pode ver).
export const PAGINA_INICIAL: Record<Perfil, string> = {
  coordenacao: '/dashboard',
  balcao: '/leitor',
};

// Fica em arquivo separado do componente por causa da regra de "fast refresh"
// do Vite: arquivos .tsx de componente devem exportar só componentes.
// (Mesmo jeito do toast, em components/feedback.)
export const AuthContexto = createContext<AuthApi | null>(null);
