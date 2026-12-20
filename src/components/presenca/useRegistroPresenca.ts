import { useCallback, useEffect, useRef, useState } from 'react';
import { registrarPresenca } from '../../services/api';
import type { IdentificacaoAluno } from '../../types';
import {
  resultadoDoErro,
  resultadoQrInvalido,
  resultadoSucesso,
  type ResultadoPresenca,
  type SaidaRegistro,
} from './resultado';

const SEM_ACAO: SaidaRegistro = { limpar: false, pedirRa: false };

// Lógica de registrar presença, usada pela tela de coleta e pelo registro manual do painel.
// Só um pedido por vez: enquanto um está em andamento, novas tentativas são ignoradas
// (a câmera pode ler o mesmo QR várias vezes por segundo).
export function useRegistroPresenca(onRegistrada?: (identificacao: IdentificacaoAluno) => void) {
  const [resultado, setResultado] = useState<ResultadoPresenca | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const emAndamento = useRef(false);

  // Guarda a versão mais nova do callback sem recriar o `registrar` a cada tela.
  const onRegistradaRef = useRef(onRegistrada);
  useEffect(() => {
    onRegistradaRef.current = onRegistrada;
  });

  const registrar = useCallback(async (identificacao: IdentificacaoAluno): Promise<SaidaRegistro> => {
    if (emAndamento.current) return SEM_ACAO;
    emAndamento.current = true;
    setOcupado(true);
    try {
      await registrarPresenca(identificacao);
      setResultado(resultadoSucesso(identificacao));
      onRegistradaRef.current?.(identificacao);
      return { limpar: true, pedirRa: false };
    } catch (erro) {
      const { resultado: r, saida } = resultadoDoErro(erro, identificacao);
      setResultado(r);
      return saida;
    } finally {
      emAndamento.current = false;
      setOcupado(false);
    }
  }, []);

  const mostrarQrInvalido = useCallback(() => setResultado(resultadoQrInvalido()), []);
  const limparResultado = useCallback(() => setResultado(null), []);

  return { resultado, ocupado, registrar, mostrarQrInvalido, limparResultado };
}