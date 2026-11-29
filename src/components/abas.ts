// valores fixos do painel, usados pelo Dashboard, pelas abas e pela tabela
// com tipos (em vez de textos soltos), o ts pega erro de digitacao

export const ABAS = ['Lista geral', 'Faltas na semana', 'Faltas justificadas', 'Evasões'] as const;
export type Aba = (typeof ABAS)[number];

// filtro de situacao da aba "Lista geral". os valores (exceto 'Todos') sao os mesmos de StatusMatricula
export const FILTROS_SITUACAO = ['Todos', 'Regular', 'Atenção', 'Risco de evasão'] as const;
export type FiltroSituacao = (typeof FILTROS_SITUACAO)[number];