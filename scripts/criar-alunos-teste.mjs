// Cria alunos de teste no Corujão local, pela própria API (POST /api/alunos),
// que já cria usuário, aluno e matrícula do jeito certo.
//
// Uso (com o backend rodando: `docker compose up` na pasta do corujao):
//   npm run dados:alunos
// Outro endereço:
//   CORUJAO_URL=http://localhost:3000/api npm run dados:alunos
//
// Pode rodar mais de uma vez: quem já existe aparece como "já existia".
// Precisa de Node 18 ou mais novo (por causa do fetch).

const URL_API = (process.env.CORUJAO_URL ?? 'http://localhost:3000/api').replace(/\/+$/, '');

// Começo do mês passado, no formato AAAA-MM-DD: assim os alunos já têm histórico.
function inicioDoMesPassado() {
  const hoje = new Date();
  const data = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-01`;
}

const dataIngresso = inicioDoMesPassado();

// RAs começando com 202690 para não se confundir com alunos de verdade.
// E-mails @teste.com e RGs inventados.
const alunos = [
  { ra: '202690001', nome: 'Ana Teste', turno: 'Vespertino' },
  { ra: '202690002', nome: 'Bruno Teste', turno: 'Noturno' },
  { ra: '202690003', nome: 'Carla Teste', turno: 'Vespertino' },
  { ra: '202690004', nome: 'Diego Teste', turno: 'Noturno' },
  { ra: '202690005', nome: 'Eduardo Teste', turno: 'Vespertino' },
  { ra: '202690006', nome: 'Fernanda Teste', turno: 'Noturno' },
  // Mesmo nome de propósito: presença por nome deve dar NOME_AMBIGUO.
  { ra: '202690007', nome: 'Maria Repetida', turno: 'Vespertino' },
  { ra: '202690008', nome: 'Maria Repetida', turno: 'Noturno' },
].map((aluno) => ({
  ...aluno,
  email: `aluno${aluno.ra}@teste.com`,
  identidade: `TESTE${aluno.ra}`,
  dataIngresso,
}));

// Códigos que significam "esse aluno já foi criado antes".
const JA_EXISTIA = new Set([
  'MATRICULA_ATIVA_EXISTENTE',
  'MATRICULA_REPETIDA',
  'EMAIL_JA_CADASTRADO',
  'IDENTIDADE_JA_CADASTRADA',
]);

let falhas = 0;
console.log(`Criando ${alunos.length} alunos em ${URL_API} (entrada em ${dataIngresso})\n`);

for (const aluno of alunos) {
  const rotulo = `${aluno.ra}  ${aluno.nome.padEnd(16)} ${aluno.turno.padEnd(10)}`;
  try {
    const resposta = await fetch(`${URL_API}/alunos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(aluno),
    });
    const corpo = await resposta.json().catch(() => null);

    if (resposta.ok) {
      console.log(`  criado        ${rotulo} nupe ${corpo?.nupe}`);
    } else if (JA_EXISTIA.has(corpo?.erro)) {
      console.log(`  já existia    ${rotulo}`);
    } else {
      falhas++;
      console.log(`  ERRO          ${rotulo} ${resposta.status} ${corpo?.erro ?? JSON.stringify(corpo)}`);
    }
  } catch (erro) {
    console.error(`\nNão consegui falar com ${URL_API}: ${erro.cause?.code ?? erro.message}`);
    console.error('O Corujão está rodando? Na pasta do corujao: docker compose up');
    process.exit(1);
  }
}

console.log(falhas ? `\n${falhas} aluno(s) com erro.` : '\nPronto. Agora crie os dias letivos (ver README).');
process.exit(falhas ? 1 : 0);
