import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { IdentificacaoAluno } from '../../types';
import type { SaidaRegistro } from './resultado';

interface FormPresencaProps {
  // Registra a presença e diz o que o formulário deve fazer depois.
  onEnviar: (identificacao: IdentificacaoAluno) => Promise<SaidaRegistro>;
  ocupado: boolean;
  // Foco automático no campo de RA ao abrir (útil dentro de um modal).
  focoInicial?: boolean;
}

// Campos para registrar presença sem a carteirinha: pelo RA ou pelo nome.
// Usado na tela de coleta (quando a câmera falha) e no registro manual do painel.
export default function FormPresenca({ onEnviar, ocupado, focoInicial = false }: FormPresencaProps) {
  const [ra, setRa] = useState('');
  const [nome, setNome] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const campoRa = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focoInicial) campoRa.current?.focus();
  }, [focoInicial]);

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const raLimpo = ra.trim();
    const nomeLimpo = nome.trim();
    if (!raLimpo && !nomeLimpo) {
      setAviso('Digite o RA ou o nome do aluno.');
      campoRa.current?.focus();
      return;
    }
    setAviso(null);
    // Se vierem os dois, vale o RA (é o que o backend também faz).
    const saida = await onEnviar(raLimpo ? { ra: raLimpo } : { nome: nomeLimpo });
    if (saida.limpar) {
      setRa('');
      setNome('');
    }
    if (saida.pedirRa || saida.limpar) campoRa.current?.focus();
  };

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div>
        <label htmlFor="campo-ra" className="mb-1 block text-sm font-bold uppercase text-slate-500">
          RA
        </label>
        <input
          id="campo-ra"
          ref={campoRa}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={ra}
          onChange={(e) => setRa(e.target.value)}
          className="w-full rounded-lg border border-slate-300 p-3 text-xl focus:border-blue-500 focus:outline-none"
          placeholder="Ex.: 202601001"
        />
      </div>
      <div>
        <label htmlFor="campo-nome" className="mb-1 block text-sm font-bold uppercase text-slate-500">
          Ou nome do aluno
        </label>
        <input
          id="campo-nome"
          type="text"
          autoComplete="off"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className="w-full rounded-lg border border-slate-300 p-3 text-xl focus:border-blue-500 focus:outline-none"
          placeholder="Nome completo"
        />
      </div>
      {aviso && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {aviso}
        </p>
      )}
      <button
        type="submit"
        disabled={ocupado}
        className="w-full rounded-lg bg-blue-900 px-4 py-3 text-xl font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {ocupado ? 'Registrando...' : 'Registrar presença'}
      </button>
    </form>
  );
}