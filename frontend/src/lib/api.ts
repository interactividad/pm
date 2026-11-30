import type { BoardData } from "@/lib/kanban";

const baseUrl = "";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const getBoard = () => request<BoardData>("/api/boards/user");

export const renameColumn = (columnId: string, title: string) =>
  request<BoardData>(`/api/boards/user/columns/${columnId}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });

export const addCard = (
  cardId: string,
  columnId: string,
  title: string,
  details: string
) =>
  request<{ id: string; title: string; details: string }>(
    `/api/boards/user/columns/${columnId}/cards`,
    {
      method: "POST",
      body: JSON.stringify({ id: cardId, title, details }),
    }
  );

export const editCard = (cardId: string, title: string, details: string) =>
  request<BoardData>(`/api/boards/user/cards/${cardId}`, {
    method: "PATCH",
    body: JSON.stringify({ title, details }),
  });

export const deleteCard = (cardId: string) =>
  request<BoardData>(`/api/boards/user/cards/${cardId}`, {
    method: "DELETE",
  });

export const moveCardApi = (
  cardId: string,
  columnId: string,
  position: number
) =>
  request<BoardData>(`/api/boards/user/cards/${cardId}/move`, {
    method: "PATCH",
    body: JSON.stringify({ columnId, position }),
  });

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ChatResult = {
  answer: string;
  boardUpdate: BoardData | null;
};

export const sendChat = (message: string, history: ChatMessage[]) =>
  request<ChatResult>("/api/ai/chat", {
    method: "POST",
    body: JSON.stringify({ message, history }),
  });
