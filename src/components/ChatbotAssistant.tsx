import React, { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import type { ChatMessageDto } from '../types/api';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Loader2,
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

const QUICK_PROMPTS = [
  'Quais salas estão livres hoje?',
  'Liste os ambientes e recursos disponíveis',
  'Recomende uma sala com ar-condicionado e projetor',
  'Quais são minhas reservas ativas?',
  'Quero reservar uma sala amanhã das 14h às 16h',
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
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, pIdx) => {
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
      workspaceName ? ` na unidade **${workspaceName}**` : ''
    }.\n\nPosso ajudar você a:\n• Consultar quando um ambiente estará disponível\n• Recomendar a melhor sala conforme os recursos que você precisa\n• Criar ou cancelar reservas direto por aqui (com envio automático de e-mail)\n\nComo posso ajudar hoje?`,
    timestamp: formatTimeNow(),
  });

  const [messages, setMessages] = useState<UiMessage[]>([createWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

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
    <div className="bg-white border border-[#b8c2cc] rounded overflow-hidden shadow-xs flex flex-col">
      {/* Cabeçalho Institucional */}
      <div className="bg-[#003366] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#002244] border border-[#2b5b8c] flex items-center justify-center">
            <Bot className="w-4 h-4 text-[#99badd]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wide">
                Assistente Virtual de Reservas (MOD-08)
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                <Sparkles className="w-2.5 h-2.5" />
                IA Conectada
              </span>
            </div>
            <p className="text-[11px] text-[#b3c7dd]">
              Converse naturalmente para consultar horários livres, receber sugestões e reservar ambientes
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={sending}
          className="inline-flex items-center gap-1.5 text-xs bg-[#002244] hover:bg-[#001830] disabled:opacity-50 text-[#cce0f5] hover:text-white px-3 py-1.5 rounded border border-[#1a4978] transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Nova Conversa</span>
        </button>
      </div>

      {/* Sugestões Rápidas */}
      <div className="px-4 py-2.5 bg-[#f8fafc] border-b border-[#e2e8f0] flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-[#003366] mr-1">Sugestões:</span>
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => sendText(prompt)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-white hover:bg-[#e8eef5] text-[#003366] border border-[#cbd5e1] transition cursor-pointer disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {errorBanner && (
        <div className="mx-4 mt-3 bg-red-50 border-l-4 border-red-700 p-2.5 text-xs text-red-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Área de Mensagens */}
      <div className="p-4 space-y-4 overflow-y-auto bg-[#f4f6f9]" style={{ height: '440px' }}>
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border ${
                  isUser
                    ? 'bg-[#003366] text-white border-[#002244]'
                    : msg.error
                    ? 'bg-red-100 text-red-700 border-red-300'
                    : 'bg-white text-[#003366] border-[#cbd5e1]'
                }`}
              >
                {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div className={`max-w-[82%] space-y-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                    isUser
                      ? 'bg-[#003366] text-white rounded-tr-xs'
                      : msg.error
                      ? 'bg-red-50 text-red-900 border border-red-200 rounded-tl-xs'
                      : 'bg-white text-[#1e293b] border border-[#d8e0e8] rounded-tl-xs'
                  }`}
                >
                  <div>{renderFormattedText(msg.content)}</div>

                  {msg.actionsExecuted && msg.actionsExecuted.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-emerald-200/70 flex flex-wrap gap-1.5">
                      {msg.actionsExecuted.map((act, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 text-[10px] font-bold"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {act}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div
                  className={`text-[10px] text-[#64748b] px-1 ${isUser ? 'text-right' : 'text-left'}`}
                >
                  {isUser ? 'Você' : 'Assistente Virtual'} • {msg.timestamp}
                </div>
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-white text-[#003366] border border-[#cbd5e1]">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="bg-white border border-[#d8e0e8] rounded-xl rounded-tl-xs px-3.5 py-2.5 text-xs text-[#475569] inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#003366]" />
              <span>Consultando ambientes e horários...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Campo de Envio */}
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-white border-t border-[#b8c2cc] flex items-end gap-2"
      >
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={sending}
          placeholder="Ex: Quero reservar o Auditório amanhã das 14h às 16h para reunião..."
          className="flex-1 resize-none border border-[#ced4da] rounded px-3 py-2 text-xs text-[#1f2933] focus:outline-none focus:border-[#003366] disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#003366] hover:bg-[#002244] disabled:opacity-50 text-white font-bold rounded text-xs uppercase tracking-wider transition cursor-pointer shrink-0"
        >
          {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          <span>Enviar</span>
        </button>
      </form>
    </div>
  );
};
