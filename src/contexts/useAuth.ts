import { useContext } from 'react';
import { AuthContexto, type AuthApi } from './auth-contexto';

// Uso em qualquer componente:
//   const { usuario, entrar, sair } = useAuth();
export function useAuth(): AuthApi {
  const contexto = useContext(AuthContexto);
  if (!contexto) {
    throw new Error('useAuth precisa estar dentro de <AuthProvider> (ver main.tsx).');
  }
  return contexto;
}
