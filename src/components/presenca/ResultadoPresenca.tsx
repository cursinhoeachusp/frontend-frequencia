import type { ResultadoPresenca as Resultado, TomResultado } from './resultado';

interface ResultadoPresencaProps {
  // null = ainda não houve nenhuma leitura.
  resultado: Resultado | null;
}

const ESTILO: Record<TomResultado, string> = {
  sucesso: 'bg-emerald-600 text-white',
  aviso: 'bg-amber-400 text-slate-900',
  erro: 'bg-red-600 text-white',
};

// Cartão grande com o resultado da última leitura. Fica visível de longe, no balcão.
export default function ResultadoPresenca({ resultado }: ResultadoPresencaProps) {
  if (!resultado) {
    return (
      <div
        role="status"
        className="flex min-h-40 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center text-xl text-slate-400"
      >
        Aguardando leitura...
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl p-6 text-center shadow-md ${ESTILO[resultado.tom]}`}
    >
      <p className="text-3xl font-bold">{resultado.titulo}</p>
      {resultado.detalhe && <p className="text-xl">{resultado.detalhe}</p>}
      <p className="text-sm opacity-80">às {resultado.hora}</p>
    </div>
  );
}