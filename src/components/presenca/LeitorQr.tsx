import { useEffect, useRef, useState } from 'react';
import type { IScannerControls } from '@zxing/browser';

interface LeitorQrProps {
  // Chamado a cada leitura. A mesma carteirinha pode ser lida várias vezes por segundo:
  // quem recebe decide o que ignorar (ver pages/Leitor.tsx).
  onLeitura: (texto: string) => void;
}

type EstadoCamera = { tipo: 'iniciando' } | { tipo: 'pronta' } | { tipo: 'erro'; mensagem: string };

// Liga a câmera traseira e fica lendo QR codes até a tela sair do ar.
async function iniciarCamera(video: HTMLVideoElement, aoLer: (texto: string) => void): Promise<IScannerControls> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new DOMException('Sem acesso à câmera', 'NotSupportedError');
  }
  // Carregada só quando a tela de coleta abre, para não pesar o painel.
  const { BrowserQRCodeReader } = await import('@zxing/browser');
  const leitor = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 150 });
  return leitor.decodeFromConstraints({ video: { facingMode: 'environment' }, audio: false }, video, (resultado) => {
    // Sem resultado, o leitor só avisa "não achei QR neste quadro": acontece o tempo todo.
    if (resultado) aoLer(resultado.getText());
  });
}

function mensagemDaCamera(erro: unknown): string {
  const nome = erro instanceof DOMException ? erro.name : '';
  if (nome === 'NotAllowedError' || nome === 'SecurityError') {
    return 'A câmera está bloqueada. Libere o acesso à câmera no navegador ou use o campo de RA abaixo.';
  }
  if (nome === 'NotFoundError' || nome === 'OverconstrainedError') {
    return 'Nenhuma câmera encontrada neste aparelho. Use o campo de RA abaixo.';
  }
  if (nome === 'NotSupportedError') {
    return 'A câmera só funciona em localhost ou em endereço https. Use o campo de RA abaixo.';
  }
  if (nome === 'NotReadableError') {
    return 'A câmera está sendo usada por outro programa. Feche-o e tente de novo.';
  }
  return 'Não foi possível ligar a câmera. Use o campo de RA abaixo.';
}

export default function LeitorQr({ onLeitura }: LeitorQrProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [estado, setEstado] = useState<EstadoCamera>({ tipo: 'iniciando' });
  // Muda quando a pessoa clica em "Tentar de novo", para religar a câmera.
  const [tentativa, setTentativa] = useState(0);

  // Sempre usa a versão mais nova de onLeitura sem religar a câmera a cada tela.
  const onLeituraRef = useRef(onLeitura);
  useEffect(() => {
    onLeituraRef.current = onLeitura;
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelado = false;
    let controles: IScannerControls | undefined;

    iniciarCamera(video, (texto) => onLeituraRef.current(texto))
      .then((c) => {
        if (cancelado) {
          // A tela já saiu do ar enquanto a câmera ligava: desliga na hora.
          c.stop();
          return;
        }
        controles = c;
        setEstado({ tipo: 'pronta' });
      })
      .catch((erro: unknown) => {
        if (!cancelado) setEstado({ tipo: 'erro', mensagem: mensagemDaCamera(erro) });
      });

    // Desliga a câmera ao sair da tela (senão a luz do aparelho fica acesa).
    return () => {
      cancelado = true;
      controles?.stop();
    };
  }, [tentativa]);

  const religar = () => {
    setEstado({ tipo: 'iniciando' });
    setTentativa((n) => n + 1);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-slate-900">
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label="Imagem da câmera"
        className="aspect-video w-full object-cover"
      />
      {estado.tipo === 'iniciando' && (
        <p className="absolute inset-0 flex items-center justify-center text-lg text-white">Ligando a câmera...</p>
      )}
      {estado.tipo === 'pronta' && (
        <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-sm font-medium text-white drop-shadow">
          Aponte para o QR code da carteirinha
        </p>
      )}
      {estado.tipo === 'erro' && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900 p-6 text-center text-white"
        >
          <p className="text-lg">{estado.mensagem}</p>
          <button
            type="button"
            onClick={religar}
            className="rounded-lg border border-white/40 px-4 py-2 text-sm font-medium hover:bg-white/10"
          >
            Tentar de novo
          </button>
        </div>
      )}
    </div>
  );
}