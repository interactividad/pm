"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { KanbanColumn } from "@/components/KanbanColumn";
import { KanbanCardPreview } from "@/components/KanbanCardPreview";
import { createId, initialData, moveCard, type BoardData, type Card } from "@/lib/kanban";
import {
  addCard,
  deleteCard,
  editCard,
  getBoard,
  moveCardApi,
  renameColumn,
} from "@/lib/api";
import { ChatWidget } from "@/components/ChatWidget";

type KanbanBoardProps = {
  onLogout?: () => void;
};

export const KanbanBoard = ({ onLogout }: KanbanBoardProps) => {
  const [board, setBoard] = useState<BoardData>(() => initialData);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [apiError, setApiError] = useState("");
  const [cardPendingDeletion, setCardPendingDeletion] = useState<Card | null>(null);

  useEffect(() => {
    getBoard()
      .then(setBoard)
      .catch(() => setApiError("No se pudo cargar el tablero guardado."));
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const cardsById = useMemo(() => board.cards, [board.cards]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCardId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCardId(null);

    if (!over || active.id === over.id) {
      return;
    }

    const activeId = active.id as string;
    const overId = over.id as string;

    const targetColumn = board.columns.find(
      (column) => column.id === overId || column.cardIds.includes(overId)
    );
    if (!targetColumn) {
      return;
    }
    const position = targetColumn.cardIds.includes(overId)
      ? targetColumn.cardIds.indexOf(overId)
      : targetColumn.cardIds.length;

    setBoard((prev) => ({
      ...prev,
      columns: moveCard(prev.columns, activeId, overId),
    }));
    moveCardApi(activeId, targetColumn.id, position)
      .then(setBoard)
      .catch(() => setApiError("No se pudo guardar el movimiento de la tarjeta."));
  };

  const handleRenameColumn = (columnId: string, title: string) => {
    setBoard((prev) => ({
      ...prev,
      columns: prev.columns.map((column) =>
        column.id === columnId ? { ...column, title } : column
      ),
    }));
  };

  const handleRenameColumnCommit = (columnId: string, title: string) => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      getBoard().then(setBoard).catch(() => setApiError("No se pudo recuperar el título."));
      return;
    }
    setBoard((prev) => ({
      ...prev,
      columns: prev.columns.map((column) =>
        column.id === columnId ? { ...column, title: trimmedTitle } : column
      ),
    }));
    renameColumn(columnId, trimmedTitle)
      .then(setBoard)
      .catch(() => setApiError("No se pudo renombrar la columna."));
  };

  const handleAddCard = (columnId: string, title: string, details: string) => {
    const id = createId("card");
    setBoard((prev) => ({
      ...prev,
      cards: {
        ...prev.cards,
        [id]: { id, title, details: details || "Sin detalles." },
      },
      columns: prev.columns.map((column) =>
        column.id === columnId
          ? { ...column, cardIds: [...column.cardIds, id] }
          : column
      ),
    }));
    addCard(id, columnId, title, details || "Sin detalles.")
      .then(() => getBoard().then(setBoard))
      .catch(() => setApiError("No se pudo añadir la tarjeta."));
  };

  const handleEditCard = (cardId: string, title: string, details: string) => {
    setBoard((prev) => ({
      ...prev,
      cards: {
        ...prev.cards,
        [cardId]: { id: cardId, title, details: details || "Sin detalles." },
      },
    }));
    editCard(cardId, title, details || "Sin detalles.")
      .then(setBoard)
      .catch(() => setApiError("No se pudo editar la tarjeta."));
  };

  const handleDeleteCard = (columnId: string, cardId: string) => {
    setBoard((prev) => {
      return {
        ...prev,
        cards: Object.fromEntries(
          Object.entries(prev.cards).filter(([id]) => id !== cardId)
        ),
        columns: prev.columns.map((column) =>
          column.id === columnId
            ? {
                ...column,
                cardIds: column.cardIds.filter((id) => id !== cardId),
              }
            : column
        ),
      };
    });
    deleteCard(cardId)
      .then(setBoard)
      .catch(() => setApiError("No se pudo eliminar la tarjeta."));
  };

  const handleConfirmDelete = () => {
    if (!cardPendingDeletion) {
      return;
    }

    const column = board.columns.find((item) =>
      item.cardIds.includes(cardPendingDeletion.id)
    );
    if (column) {
      handleDeleteCard(column.id, cardPendingDeletion.id);
    }
    setCardPendingDeletion(null);
  };

  const activeCard = activeCardId ? cardsById[activeCardId] : null;

  return (
    <div className="relative overflow-hidden">
      <ChatWidget onBoardUpdate={setBoard} />
      {cardPendingDeletion && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[rgba(3,33,71,0.42)] px-6 backdrop-blur-sm"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-card-title"
            className="w-full max-w-md rounded-[28px] border border-[var(--stroke)] bg-white p-6 shadow-[0_24px_64px_rgba(3,33,71,0.24)]"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 10v6M14 10v6" />
                </svg>
              </div>
              <div className="min-w-0">
                <h2 id="delete-card-title" className="font-display text-xl font-semibold text-[var(--navy-dark)]">
                  Eliminar tarjeta
                </h2>
                <p className="mt-2 break-words text-sm leading-6 text-[var(--gray-text)]">
                  ¿Eliminar «{cardPendingDeletion.title}»? Esta acción no se puede deshacer.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCardPendingDeletion(null)}
                className="rounded-full border border-[var(--stroke)] px-4 py-2.5 text-sm font-semibold text-[var(--navy-dark)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-full bg-red-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Eliminar
              </button>
            </div>
          </section>
        </div>
      )}
      <div className="pointer-events-none absolute left-0 top-0 h-[420px] w-[420px] -translate-x-1/3 -translate-y-1/3 rounded-full bg-[radial-gradient(circle,_rgba(32,157,215,0.25)_0%,_rgba(32,157,215,0.05)_55%,_transparent_70%)]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[520px] w-[520px] translate-x-1/4 translate-y-1/4 rounded-full bg-[radial-gradient(circle,_rgba(117,57,145,0.18)_0%,_rgba(117,57,145,0.05)_55%,_transparent_75%)]" />

      <main className="relative mx-auto flex min-h-screen w-full max-w-[1800px] flex-col gap-8 px-4 pb-16 pt-8 xl:px-8">
        {apiError && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {apiError}
          </p>
        )}
        <header className="flex flex-col gap-6 rounded-[32px] border border-[var(--stroke)] bg-white/80 p-8 shadow-[var(--shadow)] backdrop-blur">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--gray-text)]">
                Tablero Kanban único
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold text-[var(--navy-dark)]">
                Kanban Studio
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--gray-text)]">
                Mantén el avance visible. Renombra columnas, arrastra tarjetas entre etapas
                y añade notas rápidas sin perderte en ajustes.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gray-text)]">
                Enfoque
              </p>
              <p className="mt-2 text-lg font-semibold text-[var(--primary-blue)]">
                Un tablero. Cinco columnas. Cero distracciones.
              </p>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="rounded-full border border-[var(--stroke)] px-4 py-3 text-sm font-semibold text-[var(--navy-dark)]"
              >
                Cerrar sesión
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {board.columns.map((column) => (
              <div
                key={column.id}
                className="flex items-center gap-2 rounded-full border border-[var(--stroke)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--navy-dark)]"
              >
                <span className="h-2 w-2 rounded-full bg-[var(--accent-yellow)]" />
                {column.title}
              </div>
            ))}
          </div>
        </header>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <section className="grid min-w-0 gap-3 lg:grid-cols-5 xl:gap-4">
            {board.columns.map((column) => (
              <KanbanColumn
                key={column.id}
                column={column}
                cards={column.cardIds.map((cardId) => board.cards[cardId])}
                onRename={handleRenameColumn}
                onRenameCommit={handleRenameColumnCommit}
                onAddCard={handleAddCard}
                onEditCard={handleEditCard}
                onRequestDeleteCard={setCardPendingDeletion}
              />
            ))}
          </section>
          <DragOverlay>
            {activeCard ? (
              <div className="w-[260px]">
                <KanbanCardPreview card={activeCard} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>
    </div>
  );
};
