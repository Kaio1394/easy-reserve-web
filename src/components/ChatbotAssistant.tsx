import React, { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import type { ChatMessageDto } from '../types/api';
import {
  AlertCircle,
  BookOpen,
  Bot,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Minus,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from 'lucide-react';

interface ChatbotAssistantProps {
  userName?: string;
  workspaceName?: string;
  onDataChanged?: () => void | Promise<void>;
}

interface UiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  actionsExecuted?: string[];
  error?: boolean;
}

const MANUAL_URL = 'https://easy-reserve-manual.72-60-158-216.sslip.io';

const QUICK_PROMPTS = [
  'Quais salas estão livres hoje?',
  'Como preparo minha unidade passo a passo?',
  'Como funciona o controle de chaves na portaria?',
  'Quais são minhas reservas ativas?',
];

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g);
    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, pIdx) => {
          const mdLink = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
          if (mdLink) {
            return (
              <a
                key={pIdx}
                href={mdLink[2]}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-sky-700 hover:text-sky-900 inline-flex items-center gap-0.5"
              >
                <span>{mdLink[1]}</span>
                <ExternalLink className="w-2.5 h-2.5 inline shrink-0" />
              </a>
            );
          }
          if (part.startsWith('http://') || part.startsWith('https://')) {
            const cleanUrl = part.replace(/[.,;:!?]+$/, '');
            const trailing = part.slice(cleanUrl.length);
            return (
              <React.Fragment key={pIdx}>
                <a
                  href={cleanUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-sky-700 hover:text-sky-900 break-all"
                >
                  {cleanUrl}
                </a>
                {trailing}
              </React.Fragment>
            );
          }
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
              <strong key={pIdx} className="font-bold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
            return (
              <code
                key={pIdx}
                className="px-1 py-0.5 rounded bg-slate-200/80 text-[#003366] font-mono text-[11px]"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <React.Fragment key={pIdx}>{part}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

export const ChatbotAssistant: React.FC<ChatbotAssistantProps> = ({
  userName,
  workspaceName,
  onDataChanged,
}) => {
  const createWelcomeMessage = (): UiMessage => ({
    id: 'welcome',
    role: 'assistant',
    content: `Olá${userName ? `, **${userName.split(' ')[0]}**` : ''}! Sou o **Assistente Virtual do Reserva Fácil**${
      workspaceName ? ` (**${workspaceName}**)` : ''
    }.\n\nPosso consultar horários livres, criar ou cancelar reservas e **tirar qualquer dúvida sobre como usar o sistema** com base no [Manual do Usuário](${MANUAL_URL}).\n\nComo posso ajudar?`,
    timestamp: formatTimeNow(),
  });

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [messages, setMessages] = useState<UiMessage[]>([createWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setHasUnread(false);
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending, isOpen]);

  const sendText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    setErrorBanner(null);

    const historyPayload: ChatMessageDto[] = messages
      .filter((m) => m.id !== 'welcome' && !m.error)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg: UiMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: formatTimeNow(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const response = await api.chatbot.sendMessage({
        message: trimmed,
        history: historyPayload,
      });

      const botMsg: UiMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: formatTimeNow(),
        actionsExecuted: response.actionsExecuted,
      };
      setMessages((prev) => [...prev, botMsg]);

      if (!isOpen) {
        setHasUnread(true);
      }

      if (response.dataChanged && onDataChanged) {
        await onDataChanged();
      }
    } catch (err: any) {
      const msg = err?.message || 'Não foi possível obter resposta do assistente.';
      setErrorBanner(msg);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: `Desculpe, ocorreu um erro ao processar sua mensagem: ${msg}`,
          timestamp: formatTimeNow(),
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendText(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendText(input);
    }
  };

  const handleReset = () => {
    setMessages([createWelcomeMessage()]);
    setErrorBanner(null);
    setInput('');
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end">
      {/* Janela Flutuante do Chatbot (quando aberto) */}
      {isOpen && (
        <div
          className={`mb-3 bg-white border border-[#94a3b8] rounded-xl shadow-2xl overflow-hidden flex flex-col transition-all duration-200 ${
            isExpanded
              ? 'w-[calc(100vw-2rem)] sm:w-[540px] h-[min(680px,calc(100vh-7rem))]'
              : 'w-[calc(100vw-2rem)] sm:w-[390px] h-[min(540px,calc(100vh-7rem))]'
          }`}
        >
          {/* Cabeçalho do Widget */}
          <div className="bg-[#003366] text-white px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#002244] border border-[#2b5b8c] flex items-center justify-center shrink-0 relative">
                <Bot className="w-4 h-4 text-[#99badd]" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#003366]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold tracking-wide truncate">
                    Assistente Virtual
                  </span>
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-mono bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 shrink-0">
                    <Sparkles className="w-2.5 h-2.5" />
                    IA
                  </span>
                </div>
                <p className="text-[10px] text-[#b3c7dd] truncate">
                  Reservas e disponibilidade em tempo real
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <a
                href={MANUAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir Manual do Usuário completo"
                className="p-1.5 rounded hover:bg-[#002244] text-[#cce0f5] hover:text-white transition cursor-pointer inline-flex items-center gap-1 text-[10px] font-semibold"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Manual</span>
              </a>
              <button
                type="button"
                onClick={handleReset}
                disabled={sending}
                title="Nova conversa"
                className="p-1.5 rounded hover:bg-[#002244] text-[#cce0f5] hover:text-white transition cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? 'Tamanho padrão' : 'Expandir janela'}
                className="hidden sm:inline-flex p-1.5 rounded hover:bg-[#002244] text-[#cce0f5] hover:text-white transition cursor-pointer"
              >
                {isExpanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimizar assistente"
                className="p-1.5 rounded hover:bg-[#002244] text-[#cce0f5] hover:text-white transition cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Atalhos Rápidos (visíveis no início da conversa) */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-[#f8fafc] border-b border-[#e2e8f0] flex flex-wrap gap-1.5 shrink-0">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => sendText(prompt)}
                  className="text-[10px] px-2 py-1 rounded-full bg-white hover:bg-[#e8eef5] text-[#003366] border border-[#cbd5e1] transition cursor-pointer disabled:opacity-50 text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {errorBanner && (
            <div className="mx-3 mt-2 bg-red-50 border-l-4 border-red-700 p-2 text-[11px] text-red-900 flex items-center gap-1.5 shrink-0">
              <AlertCircle className="w-3.5 h-3.5 text-red-700 shrink-0" />
              <span className="truncate">{errorBanner}</span>
            </div>
          )}

          {/* Lista de Mensagens */}
          <div className="flex-1 p-3 space-y-3 overflow-y-auto bg-[#f4f6f9]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                      isUser
                        ? 'bg-[#003366] text-white border-[#002244]'
                        : msg.error
                        ? 'bg-red-100 text-red-700 border-red-300'
                        : 'bg-white text-[#003366] border-[#cbd5e1]'
                    }`}
                  >
                    {isUser ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
                  </div>

                  <div className={`max-w-[84%] space-y-1 ${isUser ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`rounded-xl px-3 py-2 text-xs leading-relaxed shadow-2xs break-words ${
                        isUser
                          ? 'bg-[#003366] text-white rounded-tr-xs'
                          : msg.error
                          ? 'bg-red-50 text-red-900 border border-red-200 rounded-tl-xs'
                          : 'bg-white text-[#1e293b] border border-[#d8e0e8] rounded-tl-xs'
                      }`}
                    >
                      <div>{renderFormattedText(msg.content)}</div>

                      {msg.actionsExecuted && msg.actionsExecuted.length > 0 && (
                        <div className="mt-2 pt-1.5 border-t border-emerald-200/70 flex flex-wrap gap-1">
                          {msg.actionsExecuted.map((act, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 text-[10px] font-bold"
                            >
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              {act}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div
                      className={`text-[9px] text-[#64748b] px-1 ${isUser ? 'text-right' : 'text-left'}`}
                    >
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start gap-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-white text-[#003366] border border-[#cbd5e1]">
                  <Bot className="w-3 h-3" />
                </div>
                <div className="bg-white border border-[#d8e0e8] rounded-xl rounded-tl-xs px-3 py-2 text-xs text-[#475569] inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#003366]" />
                  <span>Consultando sistema...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Barra de Envio */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-white border-t border-[#cbd5e1] flex items-end gap-2 shrink-0"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
              placeholder="Tire dúvidas sobre o sistema ou peça uma reserva..."
              className="flex-1 resize-none border border-[#ced4da] rounded-lg px-2.5 py-2 text-xs text-[#1f2933] focus:outline-none focus:border-[#003366] disabled:bg-slate-50 max-h-24"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              title="Enviar mensagem"
              className="inline-flex items-center justify-center p-2 bg-[#003366] hover:bg-[#002244] disabled:opacity-50 text-white rounded-lg transition cursor-pointer shrink-0"
            >
              {sending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </form>
        </div>
      )}

      {/* Botão Flutuante (Launcher / Minimizado) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="group relative inline-flex items-center gap-2.5 bg-[#003366] hover:bg-[#002244] text-white px-4 py-3 rounded-full shadow-lg hover:shadow-xl border border-[#1a4978] transition-all cursor-pointer"
        title={isOpen ? 'Minimizar Assistente Virtual' : 'Abrir Assistente Virtual'}
      >
        <div className="relative flex items-center justify-center">
          {isOpen ? (
            <Minus className="w-5 h-5 text-[#99badd]" />
          ) : (
            <MessageSquare className="w-5 h-5 text-[#99badd] group-hover:scale-110 transition-transform" />
          )}
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#003366]" />
        </div>
        <span className="hidden sm:inline text-xs font-bold tracking-wide">
          {isOpen ? 'Minimizar Chat' : 'Assistente Virtual'}
        </span>
        {hasUnread && !isOpen && (
          <span className="absolute -top-1 -left-1 w-3 h-3 rounded-full bg-amber-400 border-2 border-white animate-pulse" />
        )}
      </button>
    </div>
  );
};
