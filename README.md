# Frontend Frequência

Repositório responsável pela interface e painel administrativo do Sistema de Coleta de Frequência do Cursinho Popular EACH (CPE). Este sistema fornece as telas para a coleta de presença dos alunos e a visualização de relatórios gerenciais de evasão.

---

## Visão Geral

- **Objetivo:** Oferecer uma interface intuitiva para o registro diário de presença e acompanhamento das métricas de frequência.  
- **Público:** Voluntários do balcão (registro via câmera/manual) e coordenadores (análise do dashboard).  

---

## Tecnologias Utilizadas

- **Framework:** React (Vite)  
- **Linguagem:** TypeScript  
- **Estilização:** Tailwind CSS v3  
- **Roteamento:** React Router Dom  

---

## Como rodar

```bash
npm install
cp .env.example .env.local   # configurações locais (não vão para o git)
npm run dev
```

Abra o endereço que o Vite mostrar (normalmente `http://localhost:5173`).

### Dados de mentira ou backend de verdade

No `.env.local`:

- `VITE_USE_MOCK=true` (ou sem a variável, no `npm run dev`): tudo funciona sem backend, com dados de mentira de `src/mocks`.
- `VITE_USE_MOCK=false`: o front chama o Corujão em `http://localhost:3000` (pelo proxy do Vite).

Depois de mudar o `.env.local`, reinicie o `npm run dev`.

### Login

Todas as páginas exigem login. Quem pode ver o quê:

| Perfil | Páginas |
| --- | --- |
| `coordenacao` | `/dashboard` (painel) e `/leitor` (coleta) |
| `balcao` | só `/leitor` |

**Com dados de mentira**, use um destes usuários (senha `123456`):

- `coordenacao@teste.com`: vai para o painel.
- `balcao@teste.com`: vai para a coleta.

**Com o backend de verdade:** o Corujão ainda não tem rotas de login, então por enquanto não dá para entrar com `VITE_USE_MOCK=false`. Quando existirem, só `src/services/api.ts` precisa mudar (procure o `TODO` das rotas `/auth`).

## Dados de teste no Corujão local

Para testar com `VITE_USE_MOCK=false`, o banco local precisa de alunos e de dias letivos. Faça uma vez, nesta ordem.

### 1. Subir o Corujão

Na pasta do `corujao` (veja o README de lá para o `.env`):

```bash
docker compose up
```

Isso sobe a API (`http://localhost:3000`), o banco e o Adminer (`http://localhost:8080`), uma tela web para mexer no banco.

### 2. Criar os alunos

Nesta pasta (`frontend-frequencia`), com o Corujão rodando:

```bash
npm run dados:alunos
```

O script ([scripts/criar-alunos-teste.mjs](scripts/criar-alunos-teste.mjs)) cria 8 alunos pela própria API (`POST /api/alunos`):

- RAs de `202690001` a `202690008`, metade no turno Vespertino e metade no Noturno;
- dois alunos chamados **Maria Repetida**, um em cada turno, para testar o erro de nome repetido na presença por nome;
- data de entrada no dia 1º do mês passado, para já terem histórico.

Pode rodar de novo: quem já existe aparece como "já existia".

### 3. Criar os dias letivos

Ainda não existe rota para isso, então é direto no banco:

1. Abra `http://localhost:8080`.
2. Escolha o sistema **PostgreSQL** e entre com os dados do arquivo `.env` do Corujão: servidor `atenadados` (nome do serviço no `compose.yaml`), usuário `DB_ADMIN_USER`, senha `DB_ADMIN_PASSWORD` e base de dados `DB_NAME`.
3. Clique em **Comando SQL**, cole o conteúdo de [scripts/dias-letivos-teste.sql](scripts/dias-letivos-teste.sql) e clique em **Executar**.

Isso cria dias de aula de segunda a sexta, nos dois turnos, do começo do mês passado até daqui a 30 dias.

> **Atenção:** registrar presença só funciona se **hoje** for dia de aula no turno do aluno. Em fim de semana (ou depois dos 30 dias), a resposta sempre será "não há aula nesse dia". Basta rodar o SQL de novo para estender.
