import { useEffect, useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import type { ChatMessage, Product, Store } from '../types';
import { type BotTopic, getChatbotReply } from '../utils/marketplace';
import {
  getSavedStoreChats,
  mergeAndSaveStoreChats,
  safeJson,
} from '../utils/sellerStorage';
import { StoreBrandEmblem } from './Logo';

interface ChatDrawerProps {
  store: Store;
  product?: Product;
  onClose: () => void;
}

const BOT_QUICK_OPTIONS: { topic: BotTopic; label: string; prompt: string }[] = [
  { topic: 'stok', label: 'Cek Stok Tersedia', prompt: 'Apakah stok telur ini masih tersedia hari ini?' },
  { topic: 'harga', label: 'Tanya Harga & Grosir', prompt: 'Berapa harga satuan dan apakah bisa beli grosir/peti?' },
  { topic: 'pengiriman', label: 'Info Pengiriman Gorontalo', prompt: 'Bagaimana pengiriman dan estimasi tiba ke kecamatan saya?' },
  { topic: 'kualitas', label: 'Kualitas & Kemasan', prompt: 'Apakah telur dijamin segar dan aman dari pecah saat dikirim?' },
];

export function ChatDrawer({ store, product, onClose }: ChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => getSavedStoreChats(store.id));
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(() => getSavedStoreChats(store.id).length === 0);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    const cached = getSavedStoreChats(store.id);
    setMessages(cached);
    setLoading(cached.length === 0);

    const loadChats = () => {
      fetch(`/api/chats/${store.id}`)
        .then((res) => (res.ok ? safeJson<{ messages?: ChatMessage[] }>(res) : null))
        .then((data) => {
          if (active && data && Array.isArray(data.messages)) {
            const merged = mergeAndSaveStoreChats(store.id, data.messages);
            setMessages(merged);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    loadChats();
    const timer = window.setInterval(loadChats, 2500);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [store.id]);

  const sendMessage = async (text: string, botTopic?: BotTopic) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      let appended = false;
      try {
        const res = await fetch(`/api/chats/${store.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: trimmed,
            botTopic,
            productId: product?.id,
            storeSnapshot: store,
            productSnapshot: product,
          }),
        });
        const data = await safeJson<{ messages?: ChatMessage[] }>(res);
        if (res.ok && data && Array.isArray(data.messages)) {
          const merged = mergeAndSaveStoreChats(store.id, data.messages);
          setMessages(merged);
          if (!botTopic) setInputText('');
          appended = true;
        }
      } catch {
        // Fallback below
      }

      if (!appended) {
        const now = Date.now();
        const fallbackMsgs: ChatMessage[] = [
          {
            id: `chat-${crypto.randomUUID().slice(0, 8)}`,
            storeId: store.id,
            sender: 'buyer',
            text: trimmed,
            buyerName: 'Pembeli Gorontalo',
            productName: product?.name,
            timestamp: now,
          },
        ];
        if (botTopic) {
          fallbackMsgs.push({
            id: `chat-${crypto.randomUUID().slice(0, 8)}`,
            storeId: store.id,
            sender: 'bot',
            text: getChatbotReply(botTopic, store, product),
            timestamp: now + 200,
          });
        }
        const merged = mergeAndSaveStoreChats(store.id, fallbackMsgs);
        setMessages(merged);
        if (!botTopic) setInputText('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#261C12]/35"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat dengan ${store.name}`}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E6DFCF] bg-[#FAF8F3] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E6DFCF] bg-white px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <StoreBrandEmblem style={store.brandStyle} storeName={store.name} size={38} />
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-bold text-[#261C12]">
                {store.name}
              </h2>
              <p className="truncate text-xs text-[#6B5846]">
                Kec. {store.kecamatan} · {store.phone}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup chat"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD5C5] text-[#261C12] transition-colors duration-150 hover:bg-[#FAF8F3]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Product Context Banner */}
        {product && (
          <div className="border-b border-[#E6DFCF] bg-[#F3EEE3] px-4 py-2 text-xs text-[#261C12]">
            Menanyakan produk: <strong>{product.name}</strong> (Stok: {product.stock} {product.unit})
          </div>
        )}

        {/* Quick Auto-Bot Options */}
        <div className="border-b border-[#E6DFCF] bg-white px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#4E3620]">
            <Bot size={14} className="text-[#C88A32]" aria-hidden="true" />
            Asisten Otomatis BeliTelur — Pilih Topik Pertanyaan:
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {BOT_QUICK_OPTIONS.map((opt) => (
              <button
                key={opt.topic}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(opt.prompt, opt.topic)}
                className="rounded-lg border border-[#DDD5C5] bg-[#FAF8F3] px-2.5 py-1.5 text-xs font-medium text-[#261C12] transition-colors duration-150 hover:bg-[#F3EEE3]"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <div className="rounded-lg border border-[#E6DFCF] bg-white p-3 text-xs leading-relaxed text-[#6B5846]">
            Selamat datang di layanan chat <strong>{store.name}</strong>. Klik topik pertanyaan otomatis di atas untuk jawaban instan, atau kirim pesan langsung agar dibalas penjual dari Beranda.
          </div>

          {loading ? (
            <p className="text-center text-xs text-[#6B5846]">Memuat riwayat percakapan...</p>
          ) : (
            messages.map((msg) => {
              const isBuyer = msg.sender === 'buyer';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isBuyer ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                      isBuyer
                        ? 'bg-[#4E3620] text-white'
                        : 'border border-[#E6DFCF] bg-white text-[#261C12]'
                    }`}
                  >
                    {!isBuyer && (
                      <p className="mb-1 text-[11px] font-semibold text-[#C88A32]">
                        {msg.sender === 'bot' ? 'Asisten Otomatis Toko' : store.name}
                      </p>
                    )}
                    <p>{msg.text}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Free-text Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(inputText);
          }}
          className="flex items-center gap-2 border-t border-[#E6DFCF] bg-white p-3"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Tulis pertanyaan ke penjual..."
            aria-label="Tulis pesan ke penjual"
            className="flex-1 rounded-lg border border-[#DDD5C5] bg-white px-3 py-2.5 text-sm text-[#261C12] placeholder:text-[#9A8A78] focus:border-[#4E3620] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !inputText.trim()}
            aria-label="Kirim pesan"
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#4E3620] text-white transition-colors duration-150 hover:bg-[#3B2918] disabled:bg-[#C8B9A6]"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
