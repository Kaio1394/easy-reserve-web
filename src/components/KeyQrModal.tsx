import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, KeyRound, Printer, X } from 'lucide-react';
import type { KeyGetDto } from '../types/api';

interface KeyQrModalProps {
  keyItem: KeyGetDto | null;
  environmentName: string;
  workspaceName: string;
  onClose: () => void;
}

export const KeyQrModal: React.FC<KeyQrModalProps> = ({
  keyItem,
  environmentName,
  workspaceName,
  onClose,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!keyItem) return;
    const payload = `RESERVA_FACIL_KEY:${keyItem.id}`;
    QRCode.toDataURL(payload, {
      width: 320,
      margin: 2,
      color: { dark: '#002244', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [keyItem]);

  if (!keyItem) return null;

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `chave-qr-${keyItem.code.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
    a.click();
  };

  const handlePrint = () => {
    if (!qrDataUrl) return;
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
          .tag { width: 260px; background: #fff; border: 2px dashed #003366; border-radius: 12px; padding: 18px; text-align: center; }
          .brand { font-size: 10px; font-weight: 700; color: #003366; letter-spacing: 1px; text-transform: uppercase; }
          .code { font-size: 20px; font-weight: 800; color: #002244; font-family: monospace; margin: 6px 0 2px; }
          .env { font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 10px; }
          img { width: 170px; height: 170px; display: block; margin: 0 auto; }
          .hint { font-size: 10px; color: #64748b; margin-top: 8px; }
          @media print { body { background: #fff; } }
        </style>
      </head>
      <body>
        <div class="tag">
          <div class="brand">RESERVA FÁCIL • ${workspaceName}</div>
          <div class="code">${keyItem.code}</div>
          <div class="env">${environmentName}</div>
          <img src="${qrDataUrl}" alt="QR Code Chave" />
          <div class="hint">Escaneie no Balcão da Portaria para retirar ou devolver</div>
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

        <div className="p-6 text-center space-y-4">
          <div className="inline-block border-2 border-dashed border-[#003366]/60 rounded-xl p-5 bg-[#fafbfd]">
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
                className="w-48 h-48 mx-auto rounded border border-slate-200 bg-white p-1"
              />
            )}
            <p className="text-[11px] text-slate-500 mt-3 max-w-[220px] mx-auto">
              Imprima e fixe no chaveiro. A portaria escaneia para registrar retirada e devolução em segundos.
            </p>
          </div>

          <div className="flex items-center justify-center gap-2.5">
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#b8c2cc] text-[#003366] hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
