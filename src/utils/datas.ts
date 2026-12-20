// Formatadores de data para as telas (usados pelas Frentes 2 e 3).

const FUSO_HORARIO = 'America/Sao_Paulo';

const REGEX_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

// Datas sem hora ('2026-05-21' -> '21/05/2026').
// CUIDADO: não use new Date('2026-05-21') aqui. O JavaScript lê essa data como meia-noite no
// horário de Londres, e no Brasil isso vira 20/05 (um dia antes). Por isso separamos o texto.
// Se o texto não for uma data AAAA-MM-DD, devolve ele mesmo, sem quebrar a tela.
export function formatarData(iso: string): string {
  const partes = REGEX_DATA.exec(iso);
  if (!partes) return iso;
  const [, ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

const formatadorDataHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_HORARIO,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23', // evita "24:05" à meia-noite
});

// Data com hora, sempre no horário de Brasília, em qualquer computador:
// '2026-05-23T14:30:00Z' -> '23/05/2026 às 11:30'.
// Se o texto não for uma data e hora válidas, devolve ele mesmo.
export function formatarDataHora(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return iso;

  const partes = Object.fromEntries(
    formatadorDataHora.formatToParts(data).map((parte) => [parte.type, parte.value]),
  );
  return `${partes.day}/${partes.month}/${partes.year} às ${partes.hour}:${partes.minute}`;
}

const formatadorHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_HORARIO,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// Só a hora, no horário de Brasília: new Date('2026-05-23T14:30:00Z') -> '11:30'.
export function formatarHora(data: Date): string {
  return formatadorHora.format(data);
}

const formatadorMesAno = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_HORARIO,
  month: 'numeric',
  year: 'numeric',
});

// Mês (1 a 12) e ano de hoje, no horário de Brasília.
export function mesEAnoAtuais(): { mes: number; ano: number } {
  const partes = Object.fromEntries(formatadorMesAno.formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { mes: Number(partes.month), ano: Number(partes.year) };
}

const formatadorNomeMes = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' });

// (5, 2026) -> 'Maio de 2026'
export function nomeDoMes(mes: number, ano: number): string {
  const texto = formatadorNomeMes.format(new Date(Date.UTC(ano, mes - 1, 1)));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const DIAS_DA_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

// '2026-05-21' -> 'qui'. Usa UTC para o dia da semana não mudar conforme o fuso do computador.
export function diaDaSemana(iso: string): string {
  const partes = REGEX_DATA.exec(iso);
  if (!partes) return '';
  const data = new Date(Date.UTC(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3])));
  return DIAS_DA_SEMANA[data.getUTCDay()];
}

// '2026-05-21' -> 21
export function diaDoMes(iso: string): number {
  const partes = REGEX_DATA.exec(iso);
  return partes ? Number(partes[3]) : Number.NaN;
}