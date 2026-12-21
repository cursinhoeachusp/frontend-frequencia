import logoCpe from '../assets/logo_cpe.png';
import BotaoSair from './BotaoSair';

export default function Header() {
  return (
    <header className="flex items-center justify-between bg-white px-8 py-4 shadow-sm">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Sistema de coleta de frequência | Painel administrativo
        </h1>
        <p className="text-sm text-slate-500">Cursinho Popular EACH - USP</p>
      </div>

      <div className="flex items-center gap-6">
        <img src={logoCpe} className="w-[120px]" alt="Logo Cursinho Popular EACH" />
        <BotaoSair />
      </div>
    </header>
  );
}
