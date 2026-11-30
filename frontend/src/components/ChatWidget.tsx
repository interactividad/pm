"use client";

import { useState, type FormEvent } from "react";
import { sendChat, type ChatMessage } from "@/lib/api";
import type { BoardData } from "@/lib/kanban";

type ChatWidgetProps = {
  onBoardUpdate: (board: BoardData) => void;
};

export const ChatWidget = ({ onBoardUpdate }: ChatWidgetProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) {
      return;
    }

    const userMessage = message.trim();
    setMessage("");
    setError("");
    setHistory((current) => [
      ...current,
      { role: "user", content: userMessage },
    ]);

    try {
      const result = await sendChat(userMessage, [
        ...history,
        { role: "user", content: userMessage },
      ]);
      setHistory((current) => [
        ...current,
        { role: "assistant", content: result.answer },
      ]);
      if (result.boardUpdate) {
        onBoardUpdate(result.boardUpdate);
      }
    } catch {
      setError("El asistente de IA no está disponible.");
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {isOpen ? (
        <section className="flex h-[520px] w-[360px] flex-col rounded-[28px] border border-[var(--stroke)] bg-white shadow-[var(--shadow)]">
          <header className="flex items-center justify-between border-b border-[var(--stroke)] px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gray-text)]">
                Asistente de IA
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold text-[var(--navy-dark)]">
                Chat Kanban
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-full px-3 py-2 text-sm font-semibold text-[var(--gray-text)]"
              aria-label="Cerrar chat de IA"
            >
              Cerrar
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
            {history.map((item, index) => (
              <p
                key={`${item.role}-${index}`}
                className={
                  item.role === "user"
                    ? "ml-8 rounded-2xl bg-[var(--primary-blue)] px-4 py-3 text-sm text-white"
                    : "mr-8 rounded-2xl bg-[var(--surface)] px-4 py-3 text-sm text-[var(--navy-dark)]"
                }
              >
                {item.content}
              </p>
            ))}
            {error && (
              <p role="alert" className="text-sm font-semibold text-red-600">
                {error}
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="border-t border-[var(--stroke)] p-4">
            <div className="flex gap-2">
              <input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Pregunta sobre el tablero"
                className="min-w-0 flex-1 rounded-full border border-[var(--stroke)] px-4 py-3 text-sm text-[var(--navy-dark)] outline-none focus:border-[var(--primary-blue)]"
              />
              <button
                type="submit"
                className="rounded-full bg-[var(--secondary-purple)] px-4 py-3 text-sm font-semibold text-white"
              >
                Enviar
              </button>
            </div>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="rounded-full bg-[var(--secondary-purple)] px-5 py-3 text-sm font-semibold text-white shadow-[var(--shadow)]"
        >
          Chat IA
        </button>
      )}
    </div>
  );
};
