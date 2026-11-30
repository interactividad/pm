import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

vi.mock("@/lib/api", () => ({
  sendChat: vi.fn(async () => ({
    answer: "Hecho.",
    boardUpdate: null,
  })),
}));

import { ChatWidget } from "@/components/ChatWidget";

describe("ChatWidget", () => {
  it("opens and sends a message", async () => {
    render(<ChatWidget onBoardUpdate={() => undefined} />);
    await userEvent.click(screen.getByRole("button", { name: "Chat IA" }));
    await userEvent.type(
      screen.getByPlaceholderText("Pregunta sobre el tablero"),
      "¿Cómo está el tablero?"
    );
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(await screen.findByText("Hecho.")).toBeInTheDocument();
  });
});
