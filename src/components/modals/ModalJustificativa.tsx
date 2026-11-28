import { useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import type { DecisaoJustificativa, Justificativa } from '../../types';
import { analisarJustificativa } from '../../services/api';
import { formatarData, formatarDataHora } from '../../utils/datas';
import Carregando from '../feedback/Carregando';
import { useToast } from '../feedback/useToast';

interface ModalJustificativaProps {
  justificativa: Justificativa;
  onClose: () => void;
  onConcluido: () => void;
}

export default function ModalJustificativa({ justificativa, onClose, onConcluido }: ModalJustificativaProps) {
  const toast = useToast();
  const [enviando, setEnviando] = useState<DecisaoJustificativa | null>(null);

  const decidir = async (decisao: DecisaoJustificativa) => {
    setEnviando(decisao);
    try {
      await analisarJustificativa(justificativa.id, decisao);
    } catch (erro) {
      toast.erro(erro);
      setEnviando(null);
      return;
    }
    toast.sucesso(decisao === 'Aprovado' ? 'Justificativa aprovada.' : 'Justificativa rejeitada.');
    onClose();
    onConcluido();
  };

  const ocupado = enviando !== null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-justificativa"
        className="w-full max-w-md rounded-xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <h2 id="titulo-modal-justificativa" className="text-lg font-bold text-slate-800">Analisar Justificativa</h2>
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

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Aluno(a)</p>
              <p className="font-semibold">{justificativa.nome}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">RA</p>
              <p className="font-semibold">{justificativa.ra}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                {justificativa.datasFalta.length > 1 ? 'Datas das Faltas' : 'Data da Falta'}
              </p>
              <p className="font-semibold">{justificativa.datasFalta.map(formatarData).join(', ')}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Turno</p>
              <p className="font-semibold">{justificativa.turno}</p>
            </div>
          </div>
          <div className="rounded-md bg-slate-50 p-3 border border-slate-100">
            <p className="text-xs font-medium uppercase text-slate-500 mb-1">Motivo</p>
            <p className="text-sm text-slate-700">{justificativa.motivo}</p>
          </div>
          <p className="text-xs text-slate-500">Enviada em {formatarDataHora(justificativa.dataEnvio)}</p>
        </div>

        <div className="border-t border-slate-100 p-4 bg-slate-50 rounded-b-xl">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => void decidir('Rejeitado')}
              disabled={ocupado}
              className="flex-1 rounded-md border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              Recusar
            </button>
            <button
              type="button"
              onClick={() => void decidir('Aprovado')}
              disabled={ocupado}
              className="flex-1 rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              Aprovar Falta
            </button>
          </div>
          {ocupado && (
            <div className="mt-3 text-center">
              <Carregando variante="inline" texto="Enviando..." />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}