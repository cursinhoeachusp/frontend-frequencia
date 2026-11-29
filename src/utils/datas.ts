// formatadores de data para as telas

const FUSO_HORARIO = 'America/Sao_Paulo';
const REGEX_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

// datas sem hora, ex: ('2026-05-21' -> '21/05/2026').
// nao usar, por exemplo, new Date('2026-05-21'). O js/ts le essa data como meia-noite no
// horario de Londres, e no Brasil isso vira 20/05 (um dia antes). por isso separamos o texto
// se o texto nao for uma data AAAA-MM-DD, devolve ele mesmo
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
  hourCycle: 'h23', // evita coisas como "24:05" a meia-noite
});

export function formatarDataHora(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return iso;

  const partes = Object.fromEntries(
    formatadorDataHora.formatToParts(data).map((parte) => [parte.type, parte.value]),
  );
  return `${partes.day}/${partes.month}/${partes.year} às ${partes.hour}:${partes.minute}`;
}