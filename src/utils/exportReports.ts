import type { ReservationHistoryGetDto } from '../types/api';

const ACTION_LABELS: Record<string, string> = {
  CREATED: 'Criada',
  COMPLETED: 'Encerrada',
  CANCELLED: 'Cancelada',
  UPDATED: 'Atualizada',
  DELETED: 'Excluída',
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Ativa',
  COMPLETED: 'Concluída',
  CANCELLED: 'Cancelada',
};

function formatDateTimePt(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeCsvCell(value: string): string {
  const safe = (value ?? '').replace(/"/g, '""');
  return `"${safe}"`;
}

function escapeHtml(value: string): string {
  return (value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportReservationHistoryCsv(
  histories: ReservationHistoryGetDto[],
  unitName?: string
): void {
  const headers = [
    'Data/Hora Registro',
    'Ação',
    'Ambiente',
    'Chave',
    'Responsável',
    'Início da Reserva',
    'Término da Reserva',
    'Finalidade',
    'Status',
    'Observações',
  ];

  const rows = histories.map((h) => [
    formatDateTimePt(h.createdAt),
    ACTION_LABELS[h.action] || h.action,
    h.environmentName || '—',
    h.keyCode || '—',
    h.userName || '—',
    formatDateTimePt(h.startTime),
    formatDateTimePt(h.endTime),
    h.purpose || '—',
    STATUS_LABELS[h.status] || h.status,
    h.notes || '—',
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map((r) => r.map(escapeCsvCell).join(';')),
  ];

  // UTF-8 BOM para abrir com acentuação perfeita no Excel em português
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });

  const slugDate = new Date().toISOString().slice(0, 10);
  const safeUnit = (unitName || 'unidade')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `relatorio-reservas-${safeUnit}-${slugDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReservationHistoryPdf(
  histories: ReservationHistoryGetDto[],
  unitName?: string,
  periodLabel?: string
): void {
  const generatedAt = new Date().toLocaleString('pt-BR');
  const total = histories.length;
  const createdCount = histories.filter((h) => h.action === 'CREATED').length;
  const completedCount = histories.filter((h) => h.action === 'COMPLETED').length;
  const cancelledCount = histories.filter((h) => h.action === 'CANCELLED').length;

  const rowsHtml =
    histories.length === 0
      ? `<tr><td colspan="7" style="text-align:center;padding:18px;color:#64748b;">Nenhum registro encontrado para os filtros aplicados.</td></tr>`
      : histories
          .map(
            (h) => `
          <tr>
            <td>${escapeHtml(formatDateTimePt(h.createdAt))}</td>
            <td><strong>${escapeHtml(ACTION_LABELS[h.action] || h.action)}</strong></td>
            <td>${escapeHtml(h.environmentName || '—')}</td>
            <td style="font-family:monospace;">${escapeHtml(h.keyCode || '—')}</td>
            <td>${escapeHtml(h.userName || '—')}</td>
            <td>${escapeHtml(formatDateTimePt(h.startTime))}<br/><span style="color:#64748b;">até ${escapeHtml(formatDateTimePt(h.endTime))}</span></td>
            <td>${escapeHtml(h.purpose || h.notes || '—')}</td>
          </tr>
        `
          )
          .join('');

  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8" />
      <title>Relatório de Reservas — ${escapeHtml(unitName || 'Reserva Fácil')}</title>
      <style>
        * { box-sizing: border-box; }
        body {
          font-family: Arial, Helvetica, sans-serif;
          color: #1e293b;
          margin: 24px;
          font-size: 12px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 3px solid #003366;
          padding-bottom: 12px;
          margin-bottom: 16px;
        }
        .header h1 {
          margin: 0;
          font-size: 18px;
          color: #003366;
        }
        .header p {
          margin: 4px 0 0;
          color: #475569;
          font-size: 11px;
        }
        .meta {
          text-align: right;
          font-size: 11px;
          color: #475569;
        }
        .kpis {
          display: flex;
          gap: 12px;
          margin-bottom: 16px;
        }
        .kpi {
          flex: 1;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 10px 12px;
          background: #f8fafc;
        }
        .kpi-label {
          font-size: 10px;
          text-transform: uppercase;
          color: #64748b;
          font-weight: bold;
        }
        .kpi-value {
          font-size: 18px;
          font-weight: bold;
          color: #003366;
          margin-top: 2px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 11px;
        }
        th {
          background: #003366;
          color: #ffffff;
          text-align: left;
          padding: 8px 6px;
          font-weight: bold;
        }
        td {
          padding: 7px 6px;
          border-bottom: 1px solid #e2e8f0;
          vertical-align: top;
        }
        tr:nth-child(even) td {
          background: #f8fafc;
        }
        .footer {
          margin-top: 20px;
          border-top: 1px solid #cbd5e1;
          padding-top: 8px;
          font-size: 10px;
          color: #64748b;
          display: flex;
          justify-content: space-between;
        }
        @media print {
          body { margin: 12px; }
          @page { size: landscape; margin: 12mm; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1>RESERVA FÁCIL — Relatório de Histórico de Reservas</h1>
          <p>Unidade: <strong>${escapeHtml(unitName || 'Unidade Atual')}</strong> ${periodLabel ? `• Filtro: ${escapeHtml(periodLabel)}` : ''}</p>
        </div>
        <div class="meta">
          <div>Emitido em: <strong>${escapeHtml(generatedAt)}</strong></div>
          <div>Total de registros: <strong>${total}</strong></div>
        </div>
      </div>

      <div class="kpis">
        <div class="kpi">
          <div class="kpi-label">Registros Filtrados</div>
          <div class="kpi-value">${total}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Reservas Criadas</div>
          <div class="kpi-value">${createdCount}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Encerradas</div>
          <div class="kpi-value" style="color:#047857;">${completedCount}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Canceladas</div>
          <div class="kpi-value" style="color:#b91c1c;">${cancelledCount}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Registro</th>
            <th>Ação</th>
            <th>Ambiente</th>
            <th>Chave</th>
            <th>Responsável</th>
            <th>Período</th>
            <th>Finalidade / Observação</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="footer">
        <span>Reserva Fácil — Gestão de Espaços e Controle de Chaves</span>
        <span>Documento gerado eletronicamente em ${escapeHtml(generatedAt)}</span>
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

  const printWin = window.open('', '_blank', 'width=1024,height=720');
  if (!printWin) {
    alert('Permita pop-ups no navegador para gerar o PDF do relatório.');
    return;
  }
  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
}
