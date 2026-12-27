import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Flame,
  Plus,
  Send,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { apiFetch, ApiError, getStoredToken } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { getDishFallbackSvg, getDishImageUrl } from '../utils/foodVisuals';

interface ToolTraceStep {
  tool: string;
  label: string;
  status: 'running' | 'completed' | 'error';
  summary?: string;
}

interface DishCard {
  id: string;
  name: string;
  price: number;
  spiceLevel: number;
  vegType: string;
  jainFriendly: boolean;
  etaMinutes?: number | null;
  rating: number;
}

interface RestaurantCard {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  rating: number;
  etaMinutes?: number | null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolTrace?: ToolTraceStep[];
  cards?: {
    restaurants?: RestaurantCard[];
    dishes?: DishCard[];
    preview?: {
      confirmationId: string;
      totalAmount: number;
      estimatedMinutes: number;
      highValueRequired: boolean;
    };
  };
  needsConfirmation?: boolean;
  highValueConfirmationRequired?: boolean;
}

const SUGGESTED_PROMPTS = [
  'Find spicy vegetarian food under ₹300.',
  'Show me Jain-friendly lunch.',
  'Find food without peanuts.',
  'Show restaurants near my address.',
  'Track my latest order.',
];

export function GenieChatPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [conversationId, setConversationId] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hi${user?.profile?.fullName ? ` ${user.profile.fullName.split(' ')[0]}` : ''}! I'm Twiggy Genie. Tell me what you're craving in ${user?.profile?.city ?? 'your city'}—I'll enforce your ${user?.profile?.diet ?? 'veg'} diet${user?.profile?.allergens?.length ? ` and exclude ${user.profile.allergens.join(', ')}` : ''}.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [liveTrace, setLiveTrace] = useState<ToolTraceStep[]>([]);
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveTrace]);

  const addToCartMutation = useMutation({
    mutationFn: (dishId: string) =>
      apiFetch('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ dishId, quantity: 1 }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast('Added to cart!', 'success');
    },
    onError: (err: ApiError) => showToast(err.message, 'error'),
  });

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || streaming) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setStreaming(true);
    setLiveTrace([]);

    try {
      const apiBase = import.meta.env.VITE_API_URL
        ? `${import.meta.env.VITE_API_URL}/api`
        : '/api';
      const token = getStoredToken();

      const res = await fetch(`${apiBase}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ conversationId, message: trimmed }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Chat request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n\n');
        buffer = lines.pop() ?? '';

        for (const chunk of lines) {
          const dataLine = chunk
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!dataLine) continue;

          const event = JSON.parse(dataLine.slice(6)) as {
            type: 'trace' | 'delta' | 'cards' | 'done' | 'error';
            data: unknown;
          };

          if (event.type === 'trace') {
            const step = event.data as ToolTraceStep;
            setLiveTrace((prev) => {
              const idx = prev.findIndex(
                (p) => p.tool === step.tool && p.status === 'running'
              );
              if (idx >= 0) {
                const copy = [...prev];
                copy[idx] = step;
                return copy;
              }
              return [...prev, step];
            });
          } else if (event.type === 'done') {
            const finalData = event.data as {
              conversationId: string;
              reply: string;
              toolTrace: ToolTraceStep[];
              cards: ChatMessage['cards'];
              needsConfirmation?: boolean;
              highValueConfirmationRequired?: boolean;
            };
            setConversationId(finalData.conversationId);
            setMessages((prev) => [
              ...prev,
              {
                id: `a_${Date.now()}`,
                role: 'assistant',
                content: finalData.reply,
                toolTrace: finalData.toolTrace,
                cards: finalData.cards,
                needsConfirmation: finalData.needsConfirmation,
                highValueConfirmationRequired: finalData.highValueConfirmationRequired,
              },
            ]);
            setLiveTrace([]);
            void queryClient.invalidateQueries({ queryKey: ['cart'] });
            void queryClient.invalidateQueries({ queryKey: ['orders'] });
          }
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Chat error', 'error');
    } finally {
      setStreaming(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      {/* Scrollable Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 pb-28 md:pb-6">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const traceOpen = expandedTraces[msg.id] ?? false;

          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-xl bg-[#101827] dark:bg-[#16B8A6]/20 border border-[#16B8A6]/40 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4 text-[#16B8A6]" />
                </div>
              )}

              <div className={`space-y-2.5 flex-1 min-w-0 ${isUser ? 'items-end flex flex-col' : ''}`}>
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-[#16B8A6] text-white rounded-tr-sm max-w-[85%]'
                      : 'bg-white dark:bg-[#172334] border border-slate-200 dark:border-slate-800 rounded-tl-sm'
                  }`}
                >
                  {msg.content}
                </div>

                {/* Expandable MCP Tool Trace */}
                {msg.toolTrace && msg.toolTrace.length > 0 && (
                  <div className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101827]/70 overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedTraces((prev) => ({
                          ...prev,
                          [msg.id]: !traceOpen,
                        }))
                      }
                      className="w-full px-3 py-2 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50"
                    >
                      <span className="flex items-center gap-1.5">
                        <Wrench className="w-3.5 h-3.5 text-[#16B8A6]" />
                        MCP Tool Execution ({msg.toolTrace.length} step
                        {msg.toolTrace.length > 1 ? 's' : ''})
                      </span>
                      {traceOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {traceOpen && (
                      <div className="px-3 pb-2.5 space-y-1.5 border-t border-slate-200 dark:border-slate-800 pt-2">
                        {msg.toolTrace.map((t, i) => (
                          <div
                            key={`${t.tool}_${i}`}
                            className="flex items-center justify-between text-[11px] gap-2"
                          >
                            <span className="font-mono text-[#16B8A6]">{t.tool}</span>
                            <span className="text-slate-500 dark:text-slate-400 truncate flex-1">
                              {t.summary ?? t.label}
                            </span>
                            <span
                              className={`font-semibold uppercase text-[10px] ${
                                t.status === 'completed'
                                  ? 'text-[#16A36A]'
                                  : t.status === 'error'
                                    ? 'text-[#E05252]'
                                    : 'text-[#E9A23B]'
                              }`}
                            >
                              {t.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Recommended Dishes Grid */}
                {msg.cards?.dishes && msg.cards.dishes.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 w-full">
                    {msg.cards.dishes.slice(0, 4).map((d) => (
                      <div
                        key={d.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-2.5 flex items-center justify-between gap-2.5"
                      >
                        <img
                          src={getDishImageUrl(d.name, undefined, d.id)}
                          alt={d.name}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = getDishFallbackSvg(d.name);
                          }}
                          className="w-12 h-12 rounded-lg object-cover shrink-0 bg-slate-100 dark:bg-slate-800"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-xs truncate">{d.name}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                            <span>₹{d.price}</span>
                            <span className="flex items-center gap-0.5">
                              <Flame className="w-3 h-3 text-[#E9A23B]" />
                              {d.spiceLevel}/5
                            </span>
                            {d.etaMinutes && <span>{d.etaMinutes}m</span>}
                          </p>
                        </div>
                        <button
                          onClick={() => addToCartMutation.mutate(d.id)}
                          className="p-2 rounded-lg bg-[#16B8A6]/15 text-[#16B8A6] hover:bg-[#16B8A6] hover:text-white transition shrink-0"
                          aria-label={`Add ${d.name} to cart`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Recommended Restaurants Strip */}
                {msg.cards?.restaurants &&
                  msg.cards.restaurants.length > 0 &&
                  (!msg.cards.dishes || msg.cards.dishes.length === 0) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 w-full">
                      {msg.cards.restaurants.slice(0, 4).map((r) => (
                        <Link
                          key={r.id}
                          to={`/restaurants/${r.id}`}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-3 hover:border-[#16B8A6] transition"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-xs">{r.name}</span>
                            <span className="text-[11px] text-[#E9A23B] flex items-center gap-0.5 font-semibold">
                              <Star className="w-3 h-3 fill-current" />
                              {r.rating}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {r.cuisine} • {r.city}
                            {r.etaMinutes ? ` • ${r.etaMinutes} min` : ''}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}

                {/* Explicit Confirmation CTA */}
                {msg.needsConfirmation && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() =>
                        void sendMessage(
                          msg.highValueConfirmationRequired
                            ? 'Confirm high value order'
                            : 'Yes, confirm and place the order'
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128a59] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {msg.highValueConfirmationRequired
                        ? 'Confirm High-Value Order (>₹2,000)'
                        : 'Confirm & Place Order'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Live Tool Streaming Indicator */}
        {streaming && (
          <div className="flex gap-3 max-w-3xl">
            <div className="w-8 h-8 rounded-xl bg-[#101827] dark:bg-[#16B8A6]/20 border border-[#16B8A6]/40 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4 text-[#16B8A6] animate-pulse" />
            </div>
            <div className="rounded-2xl border border-[#16B8A6]/30 bg-white dark:bg-[#172334] px-4 py-3 text-xs space-y-1.5">
              {liveTrace.length === 0 ? (
                <span className="text-slate-500 dark:text-slate-300">
                  Genie is thinking...
                </span>
              ) : (
                liveTrace.map((t, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#16B8A6] animate-pulse" />
                    <span className="font-mono text-[#16B8A6]">{t.tool}</span>
                    <span className="text-slate-500 dark:text-slate-300">
                      {t.summary ?? t.label}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Suggested Prompts & Input */}
      <div className="border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#172334]/95 backdrop-blur-md p-3 sm:p-4 space-y-2.5 fixed md:static bottom-16 left-0 right-0 z-20">
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void sendMessage(prompt)}
              disabled={streaming}
              className="shrink-0 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-[#F6F8FA] dark:bg-[#101827] hover:border-[#16B8A6] text-xs font-medium transition disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Genie for spicy veg under ₹300, Jain lunch, or track order..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F6F8FA] dark:bg-[#101827] px-4 py-2.5 text-sm focus:outline-none focus:border-[#16B8A6]"
          />
          <button
            type="submit"
            disabled={streaming || !input.trim()}
            className="p-2.5 rounded-xl bg-[#16B8A6] hover:bg-[#139f8f] text-white transition disabled:opacity-40 shrink-0"
            aria-label="Send message"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
