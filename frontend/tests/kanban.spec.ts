import { expect, test } from "@playwright/test";

const login = async (page: import("@playwright/test").Page) => {
  await page.goto("/");
  await page.getByLabel("Usuario").fill("user");
  await page.getByLabel("Contraseña").fill("password");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
};

test("loads the kanban board", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("heading", { name: "Kanban Studio" })).toBeVisible();
  await expect(page.locator('[data-testid^="column-"]')).toHaveCount(5);
});

test("renames a column", async ({ page }) => {
  await login(page);
  const firstColumn = page.locator('[data-testid^="column-"]').first();
  const title = firstColumn.getByLabel("Título de columna");
  await title.fill("Pendientes nuevo");
  const renameResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/boards/user/columns/") &&
      response.request().method() === "PATCH"
  );
  await title.press("Enter");
  await renameResponse;
  await expect(title).toHaveValue("Pendientes nuevo");
  await page.reload();
  await expect(
    page.locator('[data-testid^="column-"]').first().getByLabel("Título de columna")
  ).toHaveValue("Pendientes nuevo");
});

test("adds a card to a column", async ({ page }) => {
  await login(page);
  const firstColumn = page.locator('[data-testid^="column-"]').first();
  const cardTitle = `Playwright card ${Date.now()}`;
  await firstColumn.getByRole("button", { name: /añadir una tarjeta/i }).click();
  await firstColumn.getByPlaceholder("Título de la tarjeta").fill(cardTitle);
  await firstColumn.getByPlaceholder("Detalles").fill("Añadida mediante E2E.");
  await firstColumn.getByRole("button", { name: /añadir tarjeta/i }).click();
  await expect(firstColumn.getByText(cardTitle)).toBeVisible();
});

test("moves a card between columns", async ({ page }) => {
  await login(page);
  const card = page.getByTestId("card-card-1");
  const targetColumn = page.getByTestId("column-col-review");
  const cardBox = await card.boundingBox();
  const columnBox = await targetColumn.boundingBox();
  if (!cardBox || !columnBox) {
    throw new Error("Unable to resolve drag coordinates.");
  }

  await page.mouse.move(
    cardBox.x + cardBox.width / 2,
    cardBox.y + cardBox.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    columnBox.x + columnBox.width / 2,
    columnBox.y + 120,
    { steps: 12 }
  );
  await page.mouse.up();
  await expect(targetColumn.getByTestId("card-card-1")).toBeVisible();
});

test("edits a card", async ({ page }) => {
  await login(page);
  const card = page.getByTestId("card-card-1");
  await card.getByRole("button", { name: /^Editar / }).click();
  await card.getByLabel(/^Editar título/).fill("Hoja de ruta actualizada");
  await card.getByLabel(/^Editar detalles/).fill("Notas actualizadas");
  await card.getByRole("button", { name: "Guardar" }).click();
  await expect(card.getByText("Hoja de ruta actualizada")).toBeVisible();
  await expect(card.getByText("Notas actualizadas")).toBeVisible();
});

test("rejects invalid credentials", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Usuario").fill("wrong");
  await page.getByLabel("Contraseña").fill("wrong");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page.getByText("Usuario o contraseña incorrectos.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kanban Studio" })).not.toBeVisible();
});

test("logs out", async ({ page }) => {
  await login(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Kanban Studio" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
});

test("asks for confirmation before deleting a card", async ({ page }) => {
  await login(page);
  const card = page.getByTestId("card-card-1");
  await card.getByRole("button", { name: /^Eliminar / }).click();

  const dialog = page.getByRole("dialog", { name: "Eliminar tarjeta" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(card).toBeVisible();
});

test("uses the AI chat", async ({ page }) => {
  await login(page);
  await page.getByRole("button", { name: "Chat IA" }).click();
  await page
    .getByPlaceholder("Pregunta sobre el tablero")
    .fill("¿Cuántas columnas tiene el tablero?");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText(/5|five/i).last()).toBeVisible({
    timeout: 120_000,
  });
});
