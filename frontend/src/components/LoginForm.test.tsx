import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginForm } from "@/components/LoginForm";

describe("LoginForm", () => {
  it("accepts valid credentials", async () => {
    const onLogin = vi.fn(() => true);
    render(<LoginForm onLogin={onLogin} />);

    await userEvent.type(screen.getByLabelText("Usuario"), "user");
    await userEvent.type(screen.getByLabelText("Contraseña"), "password");
    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(onLogin).toHaveBeenCalledWith("user", "password");
  });

  it("shows an error for invalid credentials", async () => {
    render(<LoginForm onLogin={() => false} />);

    await userEvent.type(screen.getByLabelText("Usuario"), "wrong");
    await userEvent.type(screen.getByLabelText("Contraseña"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Usuario o contraseña incorrectos."
    );
  });
});
