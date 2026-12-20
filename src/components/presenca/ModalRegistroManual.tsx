import { XMarkIcon } from '@heroicons/react/24/outline';
import FormPresenca from './FormPresenca';
import ResultadoPresenca from './ResultadoPresenca';
import { useRegistroPresenca } from './useRegistroPresenca';

interface ModalRegistroManualProps {
  onClose: () => void;
  // Chamado a cada presença registrada (o Dashboard usa para recarregar o painel,
  // porque a presença muda a frequência).
  onConcluido: () => void;
}

// Registro de presença pelo painel, sem a carteirinha. O modal continua aberto depois de cada
// registro, para a coordenação lançar vários alunos em sequência.
export default function ModalRegistroManual({ onClose, onConcluido }: ModalRegistroManualProps) {
  const { resultado, ocupado, registrar } = useRegistroPresenca(() => onConcluido());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-registro"
        className="w-full max-w-md rounded-xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <h2 id="titulo-modal-registro" className="text-lg font-bold text-slate-800">
            Registro manual de presença
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={ocupado}
            aria-label="Fechar"
            className="text-slate-400 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <FormPresenca onEnviar={registrar} ocupado={ocupado} focoInicial />
          <ResultadoPresenca resultado={resultado} />
        </div>

        <div className="flex justify-end rounded-b-xl border-t border-slate-100 bg-slate-50 p-4">
          <button
            type="button"
            onClick={onClose}
            disabled={ocupado}
            className="rounded-md px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}