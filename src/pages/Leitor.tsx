import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import LeitorQr from '../components/presenca/LeitorQr';
import FormPresenca from '../components/presenca/FormPresenca';
import ResultadoPresenca from '../components/presenca/ResultadoPresenca';
import UltimasPresencas, { type PresencaRegistrada } from '../components/presenca/UltimasPresencas';
import { pareceRa } from '../components/presenca/resultado';
import { useRegistroPresenca } from '../components/presenca/useRegistroPresenca';
import type { IdentificacaoAluno } from '../types';
import { formatarHora } from '../utils/datas';

// A câmera lê o mesmo QR várias vezes por segundo. O mesmo texto é ignorado
// até passar este tempo sem ser visto.
const IGNORAR_MESMO_CODIGO_MS = 3000;

export default function Leitor() {
  const [registradas, setRegistradas] = useState<PresencaRegistrada[]>([]);
  const proximoId = useRef(1);
  // Último texto lido pela câmera e quando (para ignorar repetições).
  const ultimaLeitura = useRef<{ texto: string; instante: number } | null>(null);

  const aoRegistrar = useCallback((identificacao: IdentificacaoAluno) => {
    const item: PresencaRegistrada = {
      id: proximoId.current++,
      aluno: 'ra' in identificacao ? identificacao.ra : identificacao.nome,
      hora: formatarHora(new Date()),
    };
    setRegistradas((atuais) => [item, ...atuais]);
  }, []);

  const { resultado, ocupado, registrar, mostrarQrInvalido } = useRegistroPresenca(aoRegistrar);

  const aoLerQr = useCallback(
    (leitura: string) => {
      const texto = leitura.trim();
      const agora = Date.now();
      const anterior = ultimaLeitura.current;
      // O prazo conta a partir da última vez que o código foi visto: enquanto a carteirinha
      // continua na frente da câmera, nada se repete. Tirando-a por 3 segundos, vale uma nova leitura.
      ultimaLeitura.current = { texto, instante: agora };
      if (anterior && anterior.texto === texto && agora - anterior.instante < IGNORAR_MESMO_CODIGO_MS) return;

      if (!pareceRa(texto)) {
        // Não chama o backend com lixo (por exemplo, o QR de um site).
        mostrarQrInvalido();
        return;
      }
      // Se já há um pedido em andamento, o registrar ignora esta leitura.
      void registrar({ ra: texto });
    },
    [registrar, mostrarQrInvalido],
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Registro de presença</h1>
          <p className="text-sm text-slate-500">Cursinho Popular EACH - USP</p>
        </div>
        <Link
          to="/dashboard"
          className="flex items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Painel
        </Link>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 p-6 md:grid-cols-2">
        <div className="space-y-6">
          <LeitorQr onLeitura={aoLerQr} />
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-800">Sem a carteirinha?</h2>
            <FormPresenca onEnviar={registrar} ocupado={ocupado} />
          </section>
        </div>

        <div className="space-y-6">
          <ResultadoPresenca resultado={resultado} />
          <UltimasPresencas itens={registradas} />
        </div>
      </main>
    </div>
  );
}
