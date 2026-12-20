import BotaoSair from '../components/BotaoSair';

// Tela provisória: a Frente 3 vai construir a coleta aqui.
// O BotaoSair é da Frente 1 (login); pode ser movido para onde fizer sentido no layout novo.
export default function Leitor() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gray-100">
      <div className="absolute right-6 top-4">
        <BotaoSair />
      </div>
      <h1 className="text-2xl font-bold text-blue-600">Leitor (Câmera e Check-in Manual)</h1>
    </div>
  );
}
