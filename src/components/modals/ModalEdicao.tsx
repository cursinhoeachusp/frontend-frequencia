import { useEffect, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, XMarkIcon } from '@heroicons/react/24/outline';
import type { Aluno, FrequenciaDetalhada, StatusPresenca, Turno } from '../../types';
import { atualizarHistorico, atualizarTurno, buscarFrequenciaDetalhada } from '../../services/api';
import { ApiError } from '../../services/erros';
import { diaDaSemana, diaDoMes, formatarData, mesEAnoAtuais, nomeDoMes } from '../../utils/datas';
import Carregando from '../feedback/Carregando';
import MensagemErro from '../feedback/MensagemErro';
import { useToast } from '../feedback/useToast';

interface ModalEdicaoProps {
  aluno: Aluno;
  onClose: () => void;
  // Chamado depois que algo foi gravado no backend (o Dashboard recarrega o painel).
  onSalvo: () => void;
}

// Dia -> novo status. Só guarda os dias que a pessoa mudou em relação ao que está gravado.
type Alteracoes = Record<number, StatusPresenca>;

interface MesAno {
  mes: number;
  ano: number;
}

// Resposta (ou erro) de uma busca de calendário. A `chave` diz de qual mês/tentativa ela é,
// para ignorar respostas antigas e saber quando ainda estamos carregando.
interface Carga {
  chave: string;
  dados?: FrequenciaDetalhada;
  erro?: unknown;
}

type Ocupado = 'salvando' | 'evadindo' | 'turno' | null;

const PROXIMO_STATUS: Record<StatusPresenca, StatusPresenca> = {
  Presente: 'Falta',
  Falta: 'Justificado',
  Justificado: 'Presente',
};

const ROTULO: Record<StatusPresenca, string> = { Presente: 'PRES', Falta: 'FALTA', Justificado: 'JUST' };
const NOME_STATUS: Record<StatusPresenca, string> = { Presente: 'Presente', Falta: 'Falta', Justificado: 'Justificada' };
const COR: Record<StatusPresenca, string> = {
  Presente: 'bg-emerald-500 text-white border-emerald-600 hover:bg-emerald-600',
  Falta: 'bg-red-500 text-white border-red-600 hover:bg-red-600',
  Justificado: 'bg-amber-500 text-white border-amber-600 hover:bg-amber-600',
};

const TURNOS: Turno[] = ['Vespertino', 'Noturno'];

export default function ModalEdicao({ aluno, onClose, onSalvo }: ModalEdicaoProps) {
  const toast = useToast();

  const [{ mes, ano }, setMesAno] = useState<MesAno>(mesEAnoAtuais);
  const [tentativa, setTentativa] = useState(0);
  const [carga, setCarga] = useState<Carga | null>(null);
  const [alteracoes, setAlteracoes] = useState<Alteracoes>({});
  // Mês para onde a pessoa quer ir, esperando ela confirmar que descarta as alterações.
  const [mesPendente, setMesPendente] = useState<MesAno | null>(null);
  const [confirmandoEvasao, setConfirmandoEvasao] = useState(false);
  const [novoTurno, setNovoTurno] = useState<Turno | ''>('');
  const [ocupado, setOcupado] = useState<Ocupado>(null);

  const atual = mesEAnoAtuais();
  const ehMesAtual = mes === atual.mes && ano === atual.ano;

  // Busca o calendário real do mês sempre que o mês muda (ou na "tentativa" de novo).
  const chave = `${mes}-${ano}-${tentativa}`;
  useEffect(() => {
    let cancelado = false;
    buscarFrequenciaDetalhada(aluno.ra, mes, ano).then(
      (dados) => {
        if (!cancelado) setCarga({ chave, dados });
      },
      (erro: unknown) => {
        if (!cancelado) setCarga({ chave, erro });
      },
    );
    return () => {
      cancelado = true;
    };
  }, [aluno.ra, mes, ano, chave]);

  const carregando = carga?.chave !== chave;
  const calendario = !carregando && carga?.dados ? carga.dados.calendario : [];
  const erroDoCalendario = !carregando && carga?.erro !== undefined ? carga.erro : undefined;

  const quantidadeAlterada = Object.keys(alteracoes).length;
  const temAlteracoes = quantidadeAlterada > 0;
  const bloqueado = ocupado !== null;

  const statusDoDia = (data: string, original: StatusPresenca): StatusPresenca =>
    alteracoes[diaDoMes(data)] ?? original;

  const alternarDia = (data: string, original: StatusPresenca) => {
    const dia = diaDoMes(data);
    const novo = PROXIMO_STATUS[statusDoDia(data, original)];
    setAlteracoes((atuais) => {
      const proximas = { ...atuais };
      // Voltou ao que já estava gravado: deixa de ser uma alteração.
      if (novo === original) delete proximas[dia];
      else proximas[dia] = novo;
      return proximas;
    });
  };

  const irParaMes = (destino: MesAno) => {
    setMesAno(destino);
    setAlteracoes({});
    setMesPendente(null);
    setConfirmandoEvasao(false);
  };

  const pedirMes = (delta: -1 | 1) => {
    const total = ano * 12 + (mes - 1) + delta;
    const destino = { mes: (total % 12) + 1, ano: Math.floor(total / 12) };
    if (temAlteracoes) setMesPendente(destino);
    else irParaMes(destino);
  };

  // Erros que significam "a tela está desatualizada": avisa, fecha e recarrega o painel.
  const tratarErro = (erro: unknown) => {
    toast.erro(erro);
    if (erro instanceof ApiError && erro.codigo === 'ALUNO_NAO_ENCONTRADO') {
      onClose();
      onSalvo();
      return;
    }
    if (erro instanceof ApiError && erro.codigo === 'DIA_NAO_LETIVO') {
      // Algum dia deixou de ser dia de aula: descarta as alterações e recarrega o mês.
      setAlteracoes({});
      setTentativa((n) => n + 1);
    }
  };

  const listaDeAlteracoes = () =>
    Object.entries(alteracoes).map(([dia, status]) => ({ dia: Number(dia), status }));

  const salvar = async () => {
    setOcupado('salvando');
    try {
      await atualizarHistorico(aluno.ra, { status: aluno.status, mes, ano, historico: listaDeAlteracoes() });
    } catch (erro) {
      tratarErro(erro);
      setOcupado(null);
      return;
    }
    toast.sucesso('Alterações salvas.');
    onClose();
    onSalvo();
  };

  // O backend ainda não tem uma rota própria para evasão: ela vai junto do histórico, e o
  // histórico não pode ir vazio. Se não houve alteração, reenviamos um dia com o status que ele já tem.
  const marcarEvadido = async () => {
    const historico = listaDeAlteracoes();
    if (historico.length === 0 && calendario.length > 0) {
      historico.push({ dia: diaDoMes(calendario[0].data), status: calendario[0].statusPresenca });
    }
    setOcupado('evadindo');
    try {
      await atualizarHistorico(aluno.ra, { status: 'Evadido', mes, ano, historico });
    } catch (erro) {
      tratarErro(erro);
      setOcupado(null);
      return;
    }
    toast.sucesso(`${aluno.nome} foi marcado como evadido.`);
    onClose();
    onSalvo();
  };

  const trocarTurno = async () => {
    if (!novoTurno) return;
    setOcupado('turno');
    try {
      await atualizarTurno(aluno.ra, novoTurno);
    } catch (erro) {
      tratarErro(erro);
      setOcupado(null);
      return;
    }
    toast.sucesso(`Turno alterado para ${novoTurno}.`);
    setNovoTurno('');
    setOcupado(null);
    // O turno define quais dias são de aula: busca o calendário de novo e atualiza o painel.
    setTentativa((n) => n + 1);
    onSalvo();
  };

  const podeEvadir = !carregando && !erroDoCalendario && (temAlteracoes || calendario.length > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-edicao"
        className="w-full max-w-lg rounded-xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-4 sticky top-0 bg-white z-10">
          <h2 id="titulo-modal-edicao" className="text-lg font-bold text-slate-800">
            Editar prontuário do aluno
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={bloqueado}
            aria-label="Fechar"
            className="text-slate-400 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* O backend não altera nome nem RA: só mostramos */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Nome do aluno</p>
              <p className="font-semibold text-slate-900">{aluno.nome}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">RA</p>
              <p className="font-mono text-slate-700">{aluno.ra}</p>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => pedirMes(-1)}
                disabled={bloqueado}
                aria-label="Mês anterior"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>
              <h3 className="text-sm font-bold uppercase text-slate-700">Presenças de {nomeDoMes(mes, ano)}</h3>
              <button
                type="button"
                onClick={() => pedirMes(1)}
                disabled={bloqueado || ehMesAtual}
                aria-label="Próximo mês"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronRightIcon className="h-5 w-5" />
              </button>
            </div>

            {mesPendente && (
              <div role="alert" className="mb-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <p className="mb-2">
                  Você tem {quantidadeAlterada} {quantidadeAlterada === 1 ? 'alteração' : 'alterações'} não{' '}
                  {quantidadeAlterada === 1 ? 'salva' : 'salvas'}. Trocar de mês descarta{' '}
                  {quantidadeAlterada === 1 ? 'a alteração' : 'as alterações'}.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMesPendente(null)}
                    className="rounded-md border border-amber-300 bg-white px-3 py-1 font-medium hover:bg-amber-100"
                  >
                    Continuar editando
                  </button>
                  <button
                    type="button"
                    onClick={() => irParaMes(mesPendente)}
                    className="rounded-md bg-amber-600 px-3 py-1 font-medium text-white hover:bg-amber-700"
                  >
                    Descartar e trocar
                  </button>
                </div>
              </div>
            )}

            {carregando ? (
              <Carregando texto="Carregando o mês..." />
            ) : erroDoCalendario !== undefined ? (
              <MensagemErro
                titulo="Não foi possível carregar o calendário"
                erro={erroDoCalendario}
                onTentarNovamente={() => setTentativa((n) => n + 1)}
              />
            ) : calendario.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Nenhum dia de aula neste mês até agora.</p>
            ) : (
              <>
                <p className="mb-2 text-right text-xs text-slate-400">Clique no dia para alternar</p>
                <div className="grid grid-cols-5 gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3">
                  {calendario.map(({ data, statusPresenca }) => {
                    const status = statusDoDia(data, statusPresenca);
                    const alterado = diaDoMes(data) in alteracoes;
                    return (
                      <button
                        key={data}
                        type="button"
                        disabled={bloqueado}
                        onClick={() => alternarDia(data, statusPresenca)}
                        aria-label={`${formatarData(data)}: ${NOME_STATUS[status]}${alterado ? ' (alterado)' : ''}`}
                        className={`flex flex-col items-center justify-center rounded-md border px-1 py-2 text-xs font-medium shadow-xs transition-all disabled:opacity-60 ${COR[status]} ${
                          alterado ? 'ring-2 ring-blue-700 ring-offset-1' : ''
                        }`}
                      >
                        <span className="text-[10px] opacity-75">{diaDaSemana(data)}</span>
                        <span className="text-sm font-bold">{diaDoMes(data)}</span>
                        <span className="mt-0.5 text-[10px] font-bold">{ROTULO[status]}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap justify-center gap-4 text-xs font-medium text-slate-500">
                  <div className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500"></span> Presente</div>
                  <div className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-red-500"></span> Falta</div>
                  <div className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500"></span> Justificada</div>
                  <div className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm ring-2 ring-blue-700"></span> Alterado</div>
                </div>
              </>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs font-bold uppercase text-slate-700">Turno</p>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="novo-turno" className="text-sm text-slate-600">Trocar para:</label>
              <select
                id="novo-turno"
                value={novoTurno}
                onChange={(e) => setNovoTurno(e.target.value as Turno | '')}
                disabled={bloqueado || temAlteracoes}
                className="rounded-md border border-slate-300 p-2 text-sm focus:border-blue-500 focus:outline-none disabled:opacity-60"
              >
                <option value="">Escolha...</option>
                {TURNOS.map((turno) => (
                  <option key={turno} value={turno}>{turno}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void trocarTurno()}
                disabled={!novoTurno || bloqueado || temAlteracoes}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {ocupado === 'turno' ? 'Trocando...' : 'Trocar turno'}
              </button>
            </div>
            {temAlteracoes && (
              <p className="mt-2 text-xs text-slate-500">Salve ou descarte as alterações de presença antes de trocar o turno.</p>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4">
            {!confirmandoEvasao ? (
              <button
                type="button"
                onClick={() => setConfirmandoEvasao(true)}
                disabled={bloqueado || !podeEvadir}
                className="rounded-md border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Marcar como evadido
              </button>
            ) : (
              <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                <p className="mb-2">
                  Marcar <strong>{aluno.nome}</strong> como evadido? Ele sai da lista de alunos ativos e vai para a aba Evasões.
                  {temAlteracoes && ' As alterações de presença deste mês também serão salvas.'}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmandoEvasao(false)}
                    disabled={bloqueado}
                    className="rounded-md border border-red-300 bg-white px-3 py-1 font-medium hover:bg-red-100 disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => void marcarEvadido()}
                    disabled={bloqueado}
                    className="rounded-md bg-red-600 px-3 py-1 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {ocupado === 'evadindo' ? 'Marcando...' : 'Confirmar evasão'}
                  </button>
                </div>
              </div>
            )}
            {!podeEvadir && !carregando && !erroDoCalendario && (
              <p className="mt-2 text-xs text-slate-500">
                Este mês não tem dia de aula. Vá para um mês anterior para marcar a evasão.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 p-4 rounded-b-xl sticky bottom-0">
          <span className="text-xs text-slate-500">
            {temAlteracoes ? `${quantidadeAlterada} ${quantidadeAlterada === 1 ? 'dia alterado' : 'dias alterados'}` : ''}
          </span>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={bloqueado}
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void salvar()}
              disabled={!temAlteracoes || bloqueado}
              className="rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white shadow-md hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {ocupado === 'salvando' ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}