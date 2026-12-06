import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { EnvironmentGetDto } from '../types/api';
import { Download, ExternalLink, Printer, QrCode, X } from 'lucide-react';

interface EnvironmentQrModalProps {
  environment: EnvironmentGetDto | null;
  unitName?: string;
  onClose: () => void;
}

function escapeHtml(value: string): string {
  return (value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const EnvironmentQrModal: React.FC<EnvironmentQrModalProps> = ({
  environment,
  unitName,
  onClose,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const roomUrl = environment
    ? `${window.location.origin}/sala/${environment.id}`
    : '';

  useEffect(() => {
    if (!environment || !roomUrl) {
      setQrDataUrl('');
      return;
    }

    QRCode.toDataURL(roomUrl, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#003366',
        light: '#ffffff',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [environment, roomUrl]);

  if (!environment) return null;

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const slug = environment.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `qrcode-${slug}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePrintPoster = () => {
    if (!qrDataUrl) return;
    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Placa QR Code — ${escapeHtml(environment.name)}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 32px;
            font-family: Arial, Helvetica, sans-serif;
            background: #ffffff;
            display: flex;
            justify-content: center;
          }
          .poster {
            width: 520px;
            border: 4px solid #003366;
            border-radius: 16px;
            overflow: hidden;
            text-align: center;
          }
          .top {
            background: #003366;
            color: #ffffff;
            padding: 24px 20px;
          }
          .brand {
            font-size: 13px;
            letter-spacing: 2px;
            text-transform: uppercase;
            color: #93c5fd;
            font-weight: bold;
          }
          .unit {
            font-size: 14px;
            margin-top: 4px;
            color: #e2e8f0;
          }
          .body {
            padding: 28px 24px;
          }
          .room-name {
            font-size: 28px;
            font-weight: bold;
            color: #003366;
            margin: 0 0 6px;
          }
          .capacity {
            font-size: 14px;
            color: #475569;
            margin: 0 0 22px;
          }
          .qr-box {
            display: inline-block;
            padding: 14px;
            border: 2px dashed #94a3b8;
            border-radius: 12px;
            background: #f8fafc;
          }
          .qr-box img {
            width: 260px;
            height: 260px;
            display: block;
          }
          .cta {
            margin: 22px 0 6px;
            font-size: 16px;
            font-weight: bold;
            color: #0f172a;
          }
          .sub {
            font-size: 13px;
            color: #475569;
            margin: 0;
          }
          .footer {
            background: #f1f5f9;
            border-top: 1px solid #cbd5e1;
            padding: 12px 16px;
            font-size: 11px;
            color: #64748b;
            font-family: monospace;
            word-break: break-all;
          }
          @media print {
            body { padding: 0; }
            @page { size: A4 portrait; margin: 18mm; }
          }
        </style>
      </head>
      <body>
        <div class="poster">
          <div class="top">
            <div class="brand">RESERVA FÁCIL</div>
            <div class="unit">${escapeHtml(unitName || 'Gestão de Ambientes e Espaços')}</div>
          </div>
          <div class="body">
            <h1 class="room-name">${escapeHtml(environment.name)}</h1>
            <p class="capacity">${
              environment.capacity
                ? `Capacidade: ${environment.capacity} pessoas`
                : 'Consulta de Agenda em Tempo Real'
            }</p>
            <div class="qr-box">
              <img src="${qrDataUrl}" alt="QR Code da sala" />
            </div>
            <p class="cta">Aponte a câmera do celular para este QR Code</p>
            <p class="sub">Veja em tempo real se a sala está livre, as reservas de hoje e agende seu horário.</p>
          </div>
          <div class="footer">${escapeHtml(roomUrl)}</div>
        </div>
        <script>
          window.onload = function() {
            window.focus();
            window.print();
          };
        </script>
      </body>
      </html>
    `;
    const win = window.open('', '_blank', 'width=720,height=860');
    if (!win) {
      alert('Permita pop-ups no navegador para imprimir a placa do QR Code.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white border border-[#b8c2cc] rounded-lg shadow-2xl w-full max-w-md overflow-hidden">
        {/* Cabeçalho */}
        <div className="bg-[#003366] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#99badd]" />
            <span className="text-xs font-bold uppercase">
              QR Code da Porta — Agenda do Dia
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[#002244] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Prévia da Placa */}
        <div className="p-5 text-center space-y-4">
          <div className="border-2 border-[#003366] rounded-lg overflow-hidden bg-white">
            <div className="bg-[#003366] text-white py-2 px-3">
              <div className="text-[10px] font-bold tracking-widest uppercase text-[#99badd]">
                RESERVA FÁCIL
              </div>
              {unitName && (
                <div className="text-[11px] text-white/90">{unitName}</div>
              )}
            </div>
            <div className="p-4 flex flex-col items-center">
              <h3 className="text-base font-bold text-[#003366]">
                {environment.name}
              </h3>
              {environment.capacity && (
                <span className="text-[11px] text-[#64748b] mb-3">
                  Capacidade: {environment.capacity} lugares
                </span>
              )}

              {qrDataUrl ? (
                <div className="p-2.5 bg-[#f8fafc] border border-dashed border-[#94a3b8] rounded-lg">
                  <img
                    src={qrDataUrl}
                    alt={`QR Code de ${environment.name}`}
                    className="w-48 h-48 block"
                  />
                </div>
              ) : (
                <div className="w-48 h-48 flex items-center justify-center text-xs text-[#64748b]">
                  Gerando QR Code...
                </div>
              )}

              <p className="mt-3 text-xs font-semibold text-[#1e293b]">
                Aponte a câmera para ver as reservas de hoje
              </p>
              <a
                href={roomUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 text-[10px] font-mono text-[#003366] hover:underline break-all inline-flex items-center gap-1"
              >
                <span>{roomUrl}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handlePrintPoster}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#003366] hover:bg-[#002244] disabled:opacity-50 text-white font-bold rounded text-xs transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / Salvar Placa</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#eef1f4] hover:bg-[#e2e8f0] text-[#003366] font-semibold rounded text-xs border border-[#b8c2cc] transition cursor-pointer"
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
