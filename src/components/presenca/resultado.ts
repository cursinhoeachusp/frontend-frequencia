import { ApiError } from '../../services/erros';
import type { IdentificacaoAluno } from '../../types';
import { formatarHora } from '../../utils/datas';

// Resultado de uma tentativa de registrar presença (cartão colorido da tela de coleta).
// - sucesso: verde. aviso: amarelo (não é um problema). erro: vermelho.
export type TomResultado = 'sucesso' | 'aviso' | 'erro';

export interface ResultadoPresenca {
  tom: TomResultado;
  titulo: string;
  detalhe?: string;
  hora: string;
}

// O que o formulário deve fazer depois da tentativa.
export interface SaidaRegistro {
  // Limpar os campos (já não há o que corrigir ou tentar de novo).
  limpar: boolean;
  // Levar o cursor para o campo de RA (nome repetido).
  pedirRa: boolean;
}

// Quantos dígitos um RA pode ter. Só para barrar lixo (ex.: um QR de site) antes de chamar o backend;
// quem decide se o aluno existe é o backend. Se o formato do RA mudar, ajuste só aqui.
const REGEX_RA = /^\d{6,12}$/;

export function pareceRa(texto: string): boolean {
  return REGEX_RA.test(texto);
}

export function descreverAluno(identificacao: IdentificacaoAluno): string {
  return 'ra' in identificacao ? `RA ${identificacao.ra}` : identificacao.nome;
}

export function resultadoSucesso(identificacao: IdentificacaoAluno): ResultadoPresenca {
  return {
    tom: 'sucesso',
    titulo: 'Presença registrada',
    detalhe: descreverAluno(identificacao),
    hora: formatarHora(new Date()),
  };
}

export function resultadoQrInvalido(): ResultadoPresenca {
  return {
    tom: 'erro',
    titulo: 'QR inválido',
    detalhe: 'Este código não é de uma carteirinha do cursinho.',
    hora: formatarHora(new Date()),
  };
}

// Traduz o erro da API para o cartão e para o que o formulário deve fazer.
export function resultadoDoErro(
  erro: unknown,
  identificacao: IdentificacaoAluno,
): { resultado: ResultadoPresenca; saida: SaidaRegistro } {
  const hora = formatarHora(new Date());
  const aluno = descreverAluno(identificacao);
  const codigo = erro instanceof ApiError ? erro.codigo : undefined;

  switch (codigo) {
    case 'PRESENCA_JA_REGISTRADA':
      return {
        resultado: { tom: 'aviso', titulo: 'Presença já registrada hoje', detalhe: aluno, hora },
        saida: { limpar: true, pedirRa: false },
      };
    case 'DIA_NAO_LETIVO':
      return {
        resultado: { tom: 'aviso', titulo: 'Não há aula hoje no turno deste aluno', detalhe: aluno, hora },
        saida: { limpar: true, pedirRa: false },
      };
    case 'NOME_AMBIGUO':
      return {
        resultado: {
          tom: 'aviso',
          titulo: 'Há mais de um aluno com esse nome',
          detalhe: 'Digite o RA do aluno.',
          hora,
        },
        saida: { limpar: false, pedirRa: true },
      };
    case 'ALUNO_NAO_ENCONTRADO':
      return {
        resultado: { tom: 'erro', titulo: 'Aluno não encontrado', detalhe: aluno, hora },
        saida: { limpar: false, pedirRa: false },
      };
    case 'SEM_CONEXAO':
    case 'TEMPO_ESGOTADO':
      return {
        resultado: { tom: 'erro', titulo: 'Sem conexão, tente de novo', detalhe: 'A leitura não foi salva.', hora },
        saida: { limpar: false, pedirRa: false },
      };
    default:
      return {
        resultado: {
          tom: 'erro',
          titulo: 'Não foi possível registrar',
          detalhe: erro instanceof Error ? erro.message : undefined,
          hora,
        },
        saida: { limpar: false, pedirRa: false },
      };
  }
}