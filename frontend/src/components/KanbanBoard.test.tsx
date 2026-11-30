import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { KanbanBoard } from "@/components/KanbanBoard";

const getFirstColumn = () => screen.getAllByTestId(/column-/i)[0];

describe("KanbanBoard", () => {
  it("renders five columns", () => {
    render(<KanbanBoard />);
    expect(screen.getAllByTestId(/column-/i)).toHaveLength(5);
  });

  it("renames a column", async () => {
    render(<KanbanBoard />);
    const column = getFirstColumn();
    const input = within(column).getByLabelText("Título de columna");
    await userEvent.clear(input);
    await userEvent.type(input, "New Name");
    expect(input).toHaveValue("New Name");
    await userEvent.tab();
    expect(input).toHaveValue("New Name");
  });

  it("adds and removes a card", async () => {
    render(<KanbanBoard />);
    const column = getFirstColumn();
    const addButton = within(column).getByRole("button", {
      name: /añadir una tarjeta/i,
    });
    await userEvent.click(addButton);

    const titleInput = within(column).getByPlaceholderText(/título de la tarjeta/i);
    await userEvent.type(titleInput, "Nueva tarjeta");
    const detailsInput = within(column).getByPlaceholderText(/detalles/i);
    await userEvent.type(detailsInput, "Notas");

    await userEvent.click(within(column).getByRole("button", { name: /añadir tarjeta/i }));

    expect(within(column).getByText("Nueva tarjeta")).toBeInTheDocument();

    const deleteButton = within(column).getByRole("button", {
      name: /eliminar nueva tarjeta/i,
    });
    await userEvent.click(deleteButton);
    expect(screen.getByRole("dialog", { name: "Eliminar tarjeta" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(within(column).getByText("Nueva tarjeta")).toBeInTheDocument();

    await userEvent.click(deleteButton);
    await userEvent.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(within(column).queryByText("Nueva tarjeta")).not.toBeInTheDocument();
  });

  it("edits a card", async () => {
    render(<KanbanBoard />);
    const column = getFirstColumn();
    const card = within(column).getByTestId("card-card-1");

    await userEvent.click(
      within(card).getByRole("button", { name: "Editar Alinear temas de la hoja de ruta" })
    );

    const titleInput = within(column).getByLabelText(
      "Editar título Alinear temas de la hoja de ruta"
    );
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "Updated roadmap");

    const detailsInput = within(column).getByLabelText(
      "Editar detalles Alinear temas de la hoja de ruta"
    );
    await userEvent.clear(detailsInput);
    await userEvent.type(detailsInput, "Updated notes");
    await userEvent.click(within(card).getByRole("button", { name: "Guardar" }));

    expect(within(column).getByText("Updated roadmap")).toBeInTheDocument();
    expect(within(column).getByText("Updated notes")).toBeInTheDocument();
  });
});
