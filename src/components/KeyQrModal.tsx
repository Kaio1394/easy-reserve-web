import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, KeyRound, Printer, X } from 'lucide-react';
import type { KeyGetDto } from '../types/api';

interface KeyQrModalProps {
  keyItem: KeyGetDto | null;
  environmentName: string;
  workspaceName: string;
  onClose: () => void;
}

type PrintSizeKey = 'small' | 'medium' | 'board';

const PRINT_SIZES: Record<
  PrintSizeKey,
  { label: string; desc: string; tagW: string; qrSize: string; codePt: string; envPt: string }
> = {
  small: {
    label: 'Chaveiro Pequeno',
    desc: '30 × 45 mm',
    tagW: '30mm',
    qrSize: '24mm',
    codePt: '9pt',
    envPt: '6.5pt',
  },
  medium: {
    label: 'Acrílico / Portaria',
    desc: '45 × 65 mm',
    tagW: '45mm',
    qrSize: '34mm',
    codePt: '13pt',
    envPt: '8.5pt',
  },
  board: {
    label: 'Quadro / Gancho',
    desc: '55 × 80 mm',
    tagW: '55mm',
    qrSize: '42mm',
    codePt: '16pt',
    envPt: '10pt',
  },
};

export const KeyQrModal: React.FC<KeyQrModalProps> = ({
  keyItem,
  environmentName,
  workspaceName,
  onClose,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [printSize, setPrintSize] = useState<PrintSizeKey>('medium');
  const [copied, setCopied] = useState(false);

  const keyUrl = keyItem ? `${window.location.origin}/chave/${keyItem.id}` : '';

  useEffect(() => {
    if (!keyItem) return;
    QRCode.toDataURL(keyUrl, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#002244', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [keyItem, keyUrl]);

  if (!keyItem) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(keyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `chave-qr-${keyItem.code.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
    a.click();
  };

  const handlePrint = () => {
    if (!qrDataUrl) return;
    const cfg = PRINT_SIZES[printSize];
    const win = window.open('', '_blank', 'width=480,height=600');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Etiqueta QR Code — Chave ${keyItem.code}</title>
        <style>
          body { font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f8fafc; }
          .tag { width: ${cfg.tagW}; box-sizing: border-box; background: #fff; border: 1.5px dashed #003366; border-radius: 6px; padding: 3mm; text-align: center; }
          .code { font-size: ${cfg.codePt}; font-weight: 800; color: #002244; font-family: monospace; margin: 0 0 1mm; line-height: 1.1; }
          .env { font-size: ${cfg.envPt}; font-weight: 600; color: #334155; margin-bottom: 2mm; line-height: 1.15; word-break: break-word; }
          img { width: ${cfg.qrSize}; height: ${cfg.qrSize}; display: block; margin: 0 auto; }
          .hint { font-size: 6pt; color: #64748b; margin-top: 1.5mm; }
          @media print { body { background: #fff; } }
        </style>
      </head>
      <body>
        <div class="tag">
          <div class="code">${keyItem.code}</div>
          <div class="env">${environmentName}</div>
          <img src="${qrDataUrl}" alt="QR Code Chave" />
          <div class="hint">Reserva Fácil • Retirar / Devolver</div>
        </div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-lg border border-[#b8c2cc] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#003366] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-300" />
            <h3 className="text-sm font-bold">Etiqueta QR Code da Chave</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/15 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 text-center space-y-4">
          <div className="inline-block border-2 border-dashed border-[#003366]/60 rounded-xl p-4 bg-[#fafbfd]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#003366]">
              RESERVA FÁCIL • {workspaceName}
            </p>
            <p className="text-xl font-extrabold font-mono text-[#002244] mt-1">
              {keyItem.code}
            </p>
            <p className="text-xs font-semibold text-slate-600 mb-3">{environmentName}</p>
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt={`QR Code da chave ${keyItem.code}`}
                className="w-44 h-44 mx-auto rounded border border-slate-200 bg-white p-1"
              />
            )}
            <p className="text-[11px] text-slate-500 mt-3 max-w-[240px] mx-auto">
              Ao apontar a câmera do celular, abre direto a tela da chave para validar a reserva e <strong>Retirar</strong> (ou <strong>Devolver</strong> na portaria).
            </p>
          </div>

          <div className="text-left space-y-1.5">
            <span className="text-[11px] font-bold text-slate-600 uppercase block">
              Tamanho da Etiqueta para Impressão:
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(PRINT_SIZES) as PrintSizeKey[]).map((k) => {
                const opt = PRINT_SIZES[k];
                const active = printSize === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPrintSize(k)}
                    className={`p-2 rounded border text-center transition cursor-pointer ${
                      active
                        ? 'bg-[#003366] text-white border-[#002244]'
                        : 'bg-white text-slate-700 border-[#b8c2cc] hover:bg-slate-50'
                    }`}
                  >
                    <span className="block text-[11px] font-bold leading-tight">{opt.label}</span>
                    <span className={`block text-[10px] mt-0.5 ${active ? 'text-blue-200' : 'text-slate-500'}`}>
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#003366] hover:bg-[#002244] text-white text-xs font-bold transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir Etiqueta</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#b8c2cc] text-[#003366] hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PNG</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#b8c2cc] text-slate-700 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado!' : 'Copiar Link'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
