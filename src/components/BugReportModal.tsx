import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import type {
  BugReportCategory,
  BugReportGetDto,
  BugReportSeverity,
} from '../types/api';
import {
  AlertCircle,
  Bug,
  CheckCircle2,
  Clock,
  Loader2,
  MailCheck,
  Send,
  X,
} from 'lucide-react';

interface BugReportModalProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORY_OPTIONS: { value: BugReportCategory; label: string }[] = [
  { value: 'BUG', label: 'Erro / Bug funcional' },
  { value: 'UI', label: 'Visual / Layout' },
  { value: 'PERFORMANCE', label: 'Lentidão / Desempenho' },
  { value: 'SUGGESTION', label: 'Sugestão de melhoria' },
  { value: 'OTHER', label: 'Outro' },
];

const SEVERITY_OPTIONS: { value: BugReportSeverity; label: string }[] = [
  { value: 'LOW', label: 'Baixa' },
  { value: 'MEDIUM', label: 'Média' },
  { value: 'HIGH', label: 'Alta' },
  { value: 'CRITICAL', label: 'Crítica' },
];

function getStatusBadge(status: string) {
  switch (status?.toUpperCase()) {
    case 'RESOLVED':
      return {
        label: 'Resolvido',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'IN_PROGRESS':
      return {
        label: 'Em Análise',
        className: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    default:
      return {
        label: 'Aberto',
        className: 'bg-rose-50 text-rose-700 border-rose-200',
      };
  }
}

function getSeverityBadge(severity: string) {
  switch (severity?.toUpperCase()) {
    case 'CRITICAL':
      return { label: 'Crítica', className: 'bg-red-100 text-red-800 border-red-200' };
    case 'HIGH':
      return { label: 'Alta', className: 'bg-orange-100 text-orange-800 border-orange-200' };
    case 'LOW':
      return { label: 'Baixa', className: 'bg-slate-100 text-slate-700 border-slate-200' };
    default:
      return { label: 'Média', className: 'bg-amber-100 text-amber-800 border-amber-200' };
  }
}

export const BugReportModal: React.FC<BugReportModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'new' | 'mine'>('new');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BugReportCategory>('BUG');
  const [severity, setSeverity] = useState<BugReportSeverity>('MEDIUM');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [myReports, setMyReports] = useState<BugReportGetDto[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSuccess(false);
  }, [open]);

  useEffect(() => {
    if (!open || tab !== 'mine') return;
    let active = true;
    setLoadingMine(true);
    api.bugReports
      .findMine()
      .then((data) => {
        if (active) setMyReports(data);
      })
      .catch(() => {
        if (active) setMyReports([]);
      })
      .finally(() => {
        if (active) setLoadingMine(false);
      });
    return () => {
      active = false;
    };
  }, [open, tab]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Preencha o título e a descrição do problema.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await api.bugReports.create({
        title: title.trim(),
        category,
        severity,
        description: description.trim(),
        pageUrl: window.location.href,
      });
      setSuccess(true);
      setTitle('');
      setDescription('');
      setCategory('BUG');
      setSeverity('MEDIUM');
    } catch (err: any) {
      setError(err?.message || 'Não foi possível enviar o reporte no momento.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg rounded-lg border border-[#b8c2cc] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#003366] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-white/15 flex items-center justify-center">
              <Bug className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <h3 className="text-sm font-bold leading-tight">Reportar Problema ou Bug</h3>
              <p className="text-[11px] text-[#b3c7dd]">
                Sua mensagem é enviada diretamente para a equipe de suporte LKSystem
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/15 transition cursor-pointer"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Switcher de Abas */}
        <div className="bg-[#f8fafc] border-b border-[#d5dde5] px-5 flex gap-4">
          <button
            type="button"
            onClick={() => {
              setTab('new');
              setError(null);
            }}
            className={`py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
              tab === 'new'
                ? 'border-[#003366] text-[#003366]'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Novo Reporte
          </button>
          <button
            type="button"
            onClick={() => setTab('mine')}
            className={`py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
              tab === 'mine'
                ? 'border-[#003366] text-[#003366]'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Meus Reportes
          </button>
        </div>

        {/* Conteúdo */}
        <div className="p-5 max-h-[75vh] overflow-y-auto">
          {tab === 'new' ? (
            success ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <MailCheck className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-slate-800">
                  Reporte enviado com sucesso!
                </h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                  Registramos seu chamado no painel da plataforma e encaminhamos uma notificação
                  por e-mail para o suporte da LKSystem. Você pode acompanhar o andamento em{' '}
                  <strong>Meus Reportes</strong>.
                </p>
                <div className="pt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSuccess(false);
                      setTab('mine');
                    }}
                    className="px-3.5 py-2 text-xs font-semibold rounded border border-[#b8c2cc] text-[#003366] hover:bg-slate-50 transition cursor-pointer"
                  >
                    Ver meus reportes
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold rounded bg-[#003366] text-white hover:bg-[#002244] transition cursor-pointer"
                  >
                    Concluir
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="flex items-start gap-2 p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Resumo do problema *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Erro ao finalizar reserva na sala Lab 02"
                    className="w-full px-3 py-2 text-xs border border-[#b8c2cc] rounded focus:outline-none focus:ring-2 focus:ring-[#003366]/30 focus:border-[#003366]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Categoria
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as BugReportCategory)}
                      className="w-full px-3 py-2 text-xs border border-[#b8c2cc] rounded bg-white focus:outline-none focus:ring-2 focus:ring-[#003366]/30 focus:border-[#003366]"
                    >
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Severidade / Impacto
                    </label>
                    <select
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as BugReportSeverity)}
                      className="w-full px-3 py-2 text-xs border border-[#b8c2cc] rounded bg-white focus:outline-none focus:ring-2 focus:ring-[#003366]/30 focus:border-[#003366]"
                    >
                      {SEVERITY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Detalhes do ocorrido *
                  </label>
                  <textarea
                    required
                    rows={4}
                    maxLength={4000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Conte o que você estava fazendo, o que esperava que acontecesse e qual erro apareceu..."
                    className="w-full px-3 py-2 text-xs border border-[#b8c2cc] rounded resize-none focus:outline-none focus:ring-2 focus:ring-[#003366]/30 focus:border-[#003366]"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    A página atual será anexada automaticamente para ajudar no diagnóstico.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    className="px-3.5 py-2 text-xs font-semibold rounded border border-[#b8c2cc] text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded bg-[#003366] text-white hover:bg-[#002244] disabled:opacity-60 transition cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Enviando...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Enviar Reporte</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )
          ) : loadingMine ? (
            <div className="py-10 flex flex-col items-center justify-center text-slate-500 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-[#003366]" />
              <span className="text-xs">Carregando seus reportes...</span>
            </div>
          ) : myReports.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-500">
                Você ainda não enviou nenhum reporte de problema.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {myReports.map((item) => {
                const statusBadge = getStatusBadge(item.status);
                const sevBadge = getSeverityBadge(item.severity);
                return (
                  <div
                    key={item.id}
                    className="border border-[#d5dde5] rounded-md p-3.5 bg-[#fafbfd] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h5 className="text-xs font-bold text-slate-800 leading-snug">
                        {item.title}
                      </h5>
                      <span
                        className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded border ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">
                      {item.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className={`px-1.5 py-0.5 rounded border font-semibold text-[10px] ${sevBadge.className}`}>
                        {sevBadge.label}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(item.createdAt).toLocaleString('pt-BR')}
                      </span>
                    </div>

                    {item.adminNotes && (
                      <div className="mt-2 p-2.5 rounded bg-blue-50/70 border border-blue-200/80 text-xs text-slate-700">
                        <span className="font-bold text-[#003366] block text-[11px] mb-0.5">
                          Retorno do Suporte LKSystem:
                        </span>
                        <span className="whitespace-pre-wrap">{item.adminNotes}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
