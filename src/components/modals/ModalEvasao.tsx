import { useState } from 'react';
import { XMarkIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import type { Aluno } from '../../types';
import { reativarMatricula } from '../../services/api';
import { ApiError } from '../../services/erros';
import Carregando from '../feedback/Carregando';
import { useToast } from '../feedback/useToast';

interface ModalEvasaoProps {
  aluno: Aluno;
  onClose: () => void;
  onConcluido: () => void;
}

export default function ModalEvasao({ aluno, onClose, onConcluido }: ModalEvasaoProps) {
  const toast = useToast();
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const reativar = async () => {
    setEnviando(true);
    try {
      await reativarMatricula(aluno.ra);
    } catch (erro) {
      toast.erro(erro);
      if (erro instanceof ApiError && erro.codigo === 'MATRICULA_NAO_EVADIDA') {
        onClose();
        onConcluido();
        return;
      }
      setEnviando(false);
      return;
    }
    toast.sucesso(`Matrícula de ${aluno.nome} reativada.`);
    onClose();
    onConcluido();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-evasao"
        className="w-full max-w-md rounded-xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-red-100 bg-red-50 p-4 rounded-t-xl">
          <div className="flex items-center gap-2 text-red-800">
            <ExclamationTriangleIcon className="w-6 h-6" />
            <h2 id="titulo-modal-evasao" className="text-lg font-bold">Detalhes da evasão</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={enviando}
            aria-label="Fechar"
            className="text-red-400 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">Aluno(a)</p>
            <p className="text-lg font-semibold text-slate-900">{aluno.nome}</p>
            <p className="text-sm text-slate-500">RA: {aluno.ra}</p>
          </div>
          <div className="rounded-md bg-slate-50 p-3 border border-slate-100">
            <p className="text-xs font-medium uppercase text-slate-500 mb-1">Faltas consecutivas</p>
            <p className="text-sm text-slate-700">{aluno.faltasConsecutivas}</p>
          </div>
          {confirmando && (
            <div role="alert" className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Será criada uma matrícula nova a partir de hoje. A frequência recomeça do zero.
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 p-4 bg-slate-50 rounded-b-xl">
          {!confirmando ? (
            <button
              type="button"
              onClick={() => setConfirmando(true)}
              className="w-full rounded-md border-2 border-emerald-600 bg-white px-4 py-2 text-sm font-bold text-emerald-600 hover:bg-emerald-50 transition-colors"
            >
              Reativar matrícula do aluno
            </button>
          ) : (
            <>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmando(false)}
                  disabled={enviando}
                  className="flex-1 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={() => void reativar()}
                  disabled={enviando}
                  className="flex-1 rounded-md bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Confirmar reativação
                </button>
              </div>
              {enviando && (
                <div className="mt-3 text-center">
                  <Carregando variante="inline" texto="Reativando..." />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}