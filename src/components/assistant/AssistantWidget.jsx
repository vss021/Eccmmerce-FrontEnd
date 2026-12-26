import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiMessageCircle, FiX, FiSend, FiRefreshCw, FiTrash2, FiCpu } from "react-icons/fi";
import { useAssistantChatMutation } from "../../api/catalog.js";
import { errMsg } from "../../api/base.js";
import { Img } from "../ui/index.jsx";
import { cn, money } from "../../lib/format.js";

const STORE_KEY = "ss_assistant_chat";
const MAX_SENT = 20;
const MAX_LEN = 2000;
const SUGGESTIONS = ["Find running shoes under ₹3000", "Track my order", "What is the return policy?"];
const GREETING = "Hi! I'm the ShopSphere assistant. I can help you find products, check delivery to your pincode, track orders and answer questions about returns and payments.";

function load() {
  try {
    const v = JSON.parse(sessionStorage.getItem(STORE_KEY) || "[]");
    return Array.isArray(v) ? v.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string") : [];
  } catch {
    return [];
  }
}
function save(messages) {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-50)));
  } catch {
    /* storage unavailable */
  }
}

/** Builds the API payload: last ≤20 messages, starting with a user turn (server requirement). */
function toPayload(messages) {
  const list = messages.filter((m) => m.content.trim()).map((m) => ({ role: m.role, content: m.content.slice(0, MAX_LEN) }));
  let tail = list.slice(-MAX_SENT);
  while (tail.length && tail[0].role !== "user") tail = tail.slice(1);
  return tail;
}

function ProductMini({ p }) {
  return (
    <Link to={`/product/${p.slug}`} className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white p-2 hover:border-green-600">
      <Img src={p.images?.[0]?.url} alt="" w={120} className="h-12 w-12 shrink-0 rounded object-cover" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-xs font-medium text-gray-900">{p.name}</span>
        <span className="mt-0.5 block text-xs font-semibold text-gray-700">
          {money(p.priceMin)}
          {p.discountPercent > 0 && <span className="ml-1 font-medium text-green-700">{p.discountPercent}% off</span>}
        </span>
      </span>
    </Link>
  );
}

function Typing() {
  return (
    <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-gray-100 px-3 py-3" role="status" aria-label="Assistant is typing">
      {[0, 150, 300].map((d) => (
        <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: `${d}ms` }} />
      ))}
    </div>
  );
}

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(load);
  const [input, setInput] = useState("");
  const [failed, setFailed] = useState(null); // error message when the last send failed
  const [chat, { isLoading }] = useAssistantChatMutation();
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const launcherRef = useRef(null);

  useEffect(() => {
    save(messages);
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        setTimeout(() => launcherRef.current?.focus(), 0);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isLoading, open, failed]);

  const request = async (history) => {
    setFailed(null);
    try {
      const res = await chat(toPayload(history)).unwrap();
      setMessages((cur) => [...cur, { role: "assistant", content: res?.reply || "Sorry, I couldn't find an answer.", products: (res?.products || []).slice(0, 4) }]);
    } catch (e) {
      setFailed(errMsg(e, "The assistant couldn't reply. Please try again."));
    }
  };

  const send = (text) => {
    const content = text.trim().slice(0, MAX_LEN);
    if (!content || isLoading) return;
    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    request(next);
  };

  const retry = () => {
    if (messages.at(-1)?.role === "user") request(messages);
  };

  const clear = () => {
    setMessages([]);
    setFailed(null);
    inputRef.current?.focus();
  };

  return (
    <>
      {!open && (
        <button
          ref={launcherRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open shopping assistant"
          aria-haspopup="dialog"
          className="fixed bottom-20 right-4 z-[55] flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white shadow-lg transition hover:bg-green-700 sm:bottom-6 sm:right-6"
        >
          <FiMessageCircle className="h-6 w-6" aria-hidden />
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="assistant-title"
          className="fixed inset-x-0 bottom-0 z-[55] flex h-[85dvh] flex-col overflow-hidden rounded-t-2xl border border-gray-200 bg-white shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[min(640px,calc(100dvh-6rem))] sm:w-[380px] sm:rounded-2xl"
        >
          <div className="flex items-center justify-between gap-2 bg-green-600 px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20"><FiCpu aria-hidden /></span>
              <div className="min-w-0">
                <h2 id="assistant-title" className="text-sm font-semibold">Shopping assistant</h2>
                <p className="truncate text-[11px] text-green-100">AI assistant — answers may be imperfect</p>
              </div>
            </div>
            <div className="flex items-center">
              {messages.length > 0 && (
                <button type="button" onClick={clear} aria-label="Clear conversation" title="Clear conversation" className="rounded-full p-2 hover:bg-white/15">
                  <FiTrash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setTimeout(() => launcherRef.current?.focus(), 0);
                }}
                aria-label="Close assistant"
                className="rounded-full p-2 hover:bg-white/15"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-4" aria-live="polite" aria-relevant="additions">
            <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-gray-100 px-3 py-2 text-sm text-gray-800">{GREETING}</div>
            {messages.length === 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-gray-500">Try asking</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-green-600 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={cn("flex flex-col", m.role === "user" ? "items-end" : "items-start")}>
                <span className="sr-only">{m.role === "user" ? "You said:" : "Assistant said:"}</span>
                <div className={cn("max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm", m.role === "user" ? "rounded-br-sm bg-green-600 text-white" : "rounded-bl-sm bg-gray-100 text-gray-800")}>
                  {m.content}
                </div>
                {m.products?.length > 0 && (
                  <div className="mt-2 grid w-full max-w-[95%] gap-2">
                    {m.products.map((p) => <ProductMini key={p._id} p={p} />)}
                  </div>
                )}
              </div>
            ))}
            {isLoading && <Typing />}
            {failed && !isLoading && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <p>{failed}</p>
                <button type="button" onClick={retry} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-red-700 underline">
                  <FiRefreshCw aria-hidden /> Try again
                </button>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-gray-200 p-3"
          >
            <div className="flex items-end gap-2">
              <label htmlFor="assistant-input" className="sr-only">Message the assistant</label>
              <textarea
                id="assistant-input"
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={MAX_LEN}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                placeholder="Ask about products, orders, returns…"
                className="max-h-28 min-h-10 flex-1 resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
              />
              <button type="submit" disabled={!input.trim() || isLoading} aria-label="Send message" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:bg-green-300">
                <FiSend className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-center text-[11px] text-gray-400">Don't share card numbers, OTPs or passwords.</p>
          </form>
        </div>
      )}
    </>
  );
}
