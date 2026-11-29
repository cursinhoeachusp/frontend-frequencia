import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

// tipagens e api
import type { Aluno, DashboardEstatisticas, Justificativa } from '../types';
import { buscarAlunos, buscarEstatisticasDashboard, buscarJustificativas } from '../services/api';

// componentes
import Header from '../components/Header';
import SummaryCards from '../components/SummaryCards';
import NavigationTabs from '../components/NavigationTabs';
import TabelaAlunos from '../components/TabelaAlunos';
import Carregando from '../components/feedback/Carregando';
import MensagemErro from '../components/feedback/MensagemErro';
import ModalEdicao from '../components/modals/ModalEdicao';
import ModalJustificativa from '../components/modals/ModalJustificativa';
import ModalEvasao from '../components/modals/ModalEvasao';
import type { Aba, FiltroSituacao } from '../components/abas';

// as quatro coisas que o painel busca, cada uma pode dar certo ou errado separadamente
type ParteDoPainel = 'ativos' | 'evadidos' | 'justificativas' | 'estatisticas';
type ErrosDeCarga = Partial<Record<ParteDoPainel, unknown>>;

const TITULO_DO_ERRO: Record<ParteDoPainel, string> = {
  ativos: 'Não foi possível carregar os alunos',
  evadidos: 'Não foi possível carregar os alunos evadidos',
  justificativas: 'Não foi possível carregar as justificativas',
  estatisticas: 'Não foi possível carregar as métricas',
};
function ordenarJustificativas(lista: Justificativa[]): Justificativa[] {
  const instante = (j: Justificativa) => {
    const tempo = Date.parse(j.dataEnvio);
    return Number.isNaN(tempo) ? 0 : tempo;
  };
  const grupo = (j: Justificativa) => (j.statusAnalise === 'Pendente' ? 0 : 1);
  return [...lista].sort((a, b) => grupo(a) - grupo(b) || instante(b) - instante(a));
}

// busca as quatro coisas ao mesmo tempo, se uma falhar,
// as outras ainda aparecem e so a parte que falhou mostra aviso
// a lista geral não traz evadidos, eles vem de um pedido separado
async function buscarPainel() {
  const [ativos, evadidos, justificativas, estatisticas] = await Promise.allSettled([
    buscarAlunos(),
    buscarAlunos({ evadidos: true }),
    buscarJustificativas(),
    buscarEstatisticasDashboard(),
  ]);
  return { ativos, evadidos, justificativas, estatisticas };
}

type ResultadoDoPainel = Awaited<ReturnType<typeof buscarPainel>>;

export default function Dashboard() {
  // estados gerais
  const [abaAtiva, setAbaAtiva] = useState<Aba>('Lista geral');
  const [filtroAtivo, setFiltroAtivo] = useState<FiltroSituacao>('Todos');

  // estados de dados da API. null = ainda não chegou.
  const [ativos, setAtivos] = useState<Aluno[] | null>(null);
  const [evadidos, setEvadidos] = useState<Aluno[] | null>(null);
  const [justificativas, setJustificativas] = useState<Justificativa[] | null>(null);
  const [estatisticas, setEstatisticas] = useState<DashboardEstatisticas | null>(null);
  const [erros, setErros] = useState<ErrosDeCarga>({});
  // true enquanto o painel busca tudo de novo (depois de uma ação ou do "Tentar de novo")
  const [atualizando, setAtualizando] = useState(false);

  // estados dos modais
  const [justificativaSelecionada, setJustificativaSelecionada] = useState<Justificativa | null>(null);
  const [alunoEditando, setAlunoEditando] = useState<Aluno | null>(null);
  const [evasaoSelecionada, setEvasaoSelecionada] = useState<Aluno | null>(null);

  const ultimaBusca = useRef(0);

  const aplicarResultado = useCallback((resultado: ResultadoDoPainel) => {
    const novosErros: ErrosDeCarga = {};

    if (resultado.ativos.status === 'fulfilled') setAtivos(resultado.ativos.value);
    else novosErros.ativos = resultado.ativos.reason;

    if (resultado.evadidos.status === 'fulfilled') setEvadidos(resultado.evadidos.value);
    else novosErros.evadidos = resultado.evadidos.reason;

    if (resultado.justificativas.status === 'fulfilled') setJustificativas(resultado.justificativas.value);
    else novosErros.justificativas = resultado.justificativas.reason;

    if (resultado.estatisticas.status === 'fulfilled') setEstatisticas(resultado.estatisticas.value);
    else novosErros.estatisticas = resultado.estatisticas.reason;

    setErros(novosErros);
  }, []);

  const carregarTudo = useCallback(() => {
    const numero = ++ultimaBusca.current;
    return buscarPainel().then((resultado) => {
      if (numero === ultimaBusca.current) aplicarResultado(resultado);
    });
  }, [aplicarResultado]);

  const recarregar = useCallback(async () => {
    setAtualizando(true);
    try {
      await carregarTudo();
    } finally {
      setAtualizando(false);
    }
  }, [carregarTudo]);

  useEffect(() => {
    void carregarTudo();
  }, [carregarTudo]);

  // TODO (Frente 3): quando o ModalEdicao passar a salvar no backend, trocar por
  // onSalvo={recarregar} e apagar esta funcao (hoje so altera a lista na memoria).
  const salvarEdicaoAluno = (alunoAtualizado: Aluno) => {
    setAtivos((atuais) => atuais && atuais.map((a) => (a.ra === alunoAtualizado.ra ? alunoAtualizado : a)));
    setAlunoEditando(null);
  };

  const alunosDaAba = useMemo<Aluno[]>(() => {
    if (abaAtiva === 'Lista geral') {
      return (ativos ?? []).filter((a) => filtroAtivo === 'Todos' || a.status === filtroAtivo);
    }
    if (abaAtiva === 'Faltas na semana') {
      return (ativos ?? [])
        .filter((a) => a.faltasNaSemana > 0)
        .sort((a, b) => b.faltasNaSemana - a.faltasNaSemana);
    }
    if (abaAtiva === 'Evasões') return evadidos ?? [];
    return [];
  }, [abaAtiva, filtroAtivo, ativos, evadidos]);

  const justificativasOrdenadas = useMemo(
    () => ordenarJustificativas(justificativas ?? []),
    [justificativas],
  );

  const totalPendentes = useMemo(
    () => (justificativas ?? []).filter((j) => j.statusAnalise === 'Pendente').length,
    [justificativas],
  );

  const parteDaAba: ParteDoPainel =
    abaAtiva === 'Evasões' ? 'evadidos' : abaAtiva === 'Faltas justificadas' ? 'justificativas' : 'ativos';
  const dadosDaAba =
    parteDaAba === 'evadidos' ? evadidos : parteDaAba === 'justificativas' ? justificativas : ativos;

  let conteudoDaAba: ReactNode;
  if (parteDaAba in erros && !atualizando) {
    conteudoDaAba = (
      <MensagemErro
        titulo={TITULO_DO_ERRO[parteDaAba]}
        erro={erros[parteDaAba]}
        onTentarNovamente={recarregar}
      />
    );
  } else if (dadosDaAba === null) {
    conteudoDaAba = <Carregando texto="Carregando..." />;
  } else {
    conteudoDaAba = (
      <TabelaAlunos
        abaAtiva={abaAtiva}
        filtroAtivo={filtroAtivo}
        setFiltroAtivo={setFiltroAtivo}
        alunos={alunosDaAba}
        justificativas={justificativasOrdenadas}
        onEditAluno={(aluno) => setAlunoEditando(aluno)}
        onAnalyzeJustificativa={(just) => setJustificativaSelecionada(just)}
        onViewEvasao={(aluno) => setEvasaoSelecionada(aluno)}
      />
    );
  }

  let cartoes: ReactNode;
  if ('estatisticas' in erros && !atualizando) {
    cartoes = (
      <div className="mb-6">
        <MensagemErro
          titulo={TITULO_DO_ERRO.estatisticas}
          erro={erros.estatisticas}
          onTentarNovamente={recarregar}
        />
      </div>
    );
  } else if (estatisticas === null) {
    cartoes = <Carregando texto="Carregando métricas..." />;
  } else {
    cartoes = <SummaryCards dados={estatisticas} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 relative">

      {/* modais */}
      {alunoEditando && (
        <ModalEdicao
          aluno={alunoEditando}
          onClose={() => setAlunoEditando(null)}
          onSave={salvarEdicaoAluno}
        />
      )}

      {justificativaSelecionada && (
        <ModalJustificativa
          justificativa={justificativaSelecionada}
          onClose={() => setJustificativaSelecionada(null)}
          onConcluido={recarregar}
        />
      )}

      {evasaoSelecionada && (
        <ModalEvasao
          aluno={evasaoSelecionada}
          onClose={() => setEvasaoSelecionada(null)}
          onConcluido={recarregar}
        />
      )}

      {/* header */}
      <Header />

      <main className="mx-auto max-w-7xl px-8 py-6">

        {/* cards superiores */}
        {cartoes}

        {/* area principal */}
        <div className="rounded-xl bg-white shadow-sm border border-slate-100 p-6">

          <NavigationTabs
            abaAtiva={abaAtiva}
            setAbaAtiva={setAbaAtiva}
            totalJustificativas={totalPendentes}
          />

          {atualizando && (
            <div className="mb-4">
              <Carregando variante="inline" texto="Atualizando..." />
            </div>
          )}

          {conteudoDaAba}

        </div>
      </main>
    </div>
  );
}