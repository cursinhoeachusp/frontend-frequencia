export interface PresencaRegistrada {
  // Número crescente, só para a lista do React.
  id: number;
  // RA ou nome, como foi informado.
  aluno: string;
  hora: string;
}

interface UltimasPresencasProps {
  itens: PresencaRegistrada[];
}

// Presenças registradas desde que a tela foi aberta (a mais recente primeiro).
export default function UltimasPresencas({ itens }: UltimasPresencasProps) {
  return (
    <section aria-labelledby="titulo-ultimas">
      <h2 id="titulo-ultimas" className="mb-2 text-sm font-bold uppercase text-slate-500">
        Registradas nesta sessão ({itens.length})
      </h2>
      {itens.length === 0 ? (
        <p className="text-sm text-slate-400">Nenhuma presença registrada ainda.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
          {itens.map((item) => (
            <li key={item.id} className="flex items-center justify-between px-4 py-3 text-lg">
              <span className="font-semibold text-slate-800">{item.aluno}</span>
              <span className="text-slate-500">{item.hora}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}