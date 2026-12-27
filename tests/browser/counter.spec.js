import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const counter = (page) => page.locator("#root main.stage");
const arrived = (page) => expect(page.locator("html")).toHaveAttribute("data-stage", "done");

/** Opens the app as somebody without an account, with the sample tasks. */
test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && page.errors.push(m.text()));
  await page.goto("./");
  await page.getByRole("button", { name: "Try it now, no account needed" }).click();
  await expect(counter(page)).toContainText("Renew the parking permit");
  await arrived(page);
});

test.afterEach(({ page }) => expect(page.errors).toEqual([]));

test("a ticket is written, joins the line, and is still there after a reload", async ({ page }) => {
  await page.getByRole("button", { name: "Take a number: add a task" }).click();
  const machine = page.getByRole("dialog", { name: "Take a number" });
  const words = machine.getByRole("textbox", { name: "What needs doing?" });
  await expect(words).toBeFocused();
  await words.fill("Return the library books tomorrow");
  await expect(machine.getByRole("radio", { name: "Tomorrow" })).toBeChecked(); // it heard the day
  await machine.getByRole("button", { name: "Tear it off" }).filter({ visible: true }).click();
  await expect(machine).toBeHidden();
  await page.reload();
  await page.getByRole("button", { name: "8 waiting" }).click();
  await expect(page.getByRole("dialog", { name: "Waiting" })).toContainText("Return the library books tomorrow");
});

test("done serves the next ticket, and can be undone", async ({ page }) => {
  await expect(page.getByRole("button", { name: "2 served" })).toBeVisible();
  await page.getByRole("button", { name: /^Done/ }).click();
  await expect(page.getByRole("button", { name: "3 served" })).toBeVisible();
  await expect(counter(page)).not.toContainText("Renew the parking permit");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(counter(page)).toContainText("Renew the parking permit");
  await expect(page.getByRole("button", { name: "2 served" })).toBeVisible();
});

test("the calendar comes out without a jump, and the ticket can still be sent", async ({ page }) => {
  await page.getByRole("button", { name: "Take a number: add a task" }).click();
  const machine = page.getByRole("dialog", { name: "Take a number" });
  await machine.getByRole("textbox").fill("Service the bike");
  await page.waitForTimeout(900); // the ticket has come out of the machine
  await machine.locator(".pick", { hasText: "Pick day" }).click();
  // Frame by frame, the paper only gets longer.
  const heights = await page.evaluate(async () => {
    const seen = [];
    for (let i = 0; i < 40; i++) {
      seen.push(document.querySelector(".fold")?.offsetHeight ?? 0);
      await new Promise(requestAnimationFrame);
    }
    return seen;
  });
  expect(heights).toEqual([...heights].sort((a, b) => a - b));
  const day = machine.getByRole("gridcell", { disabled: false }).nth(9);
  await day.click();
  await expect(machine.getByRole("group", { name: "Pick a day" })).toHaveCount(0);
  await expect(machine.getByRole("radio", { name: /^Pick day, now/ })).toBeChecked();
  const send = machine.getByRole("button", { name: "Tear it off" }).filter({ visible: true });
  await expect(send).toBeInViewport({ ratio: 1 });
  await send.click();
  await expect(machine).toBeHidden();
});

test("the keyboard does it all", async ({ page, isMobile }) => {
  test.skip(isMobile, "there is no keyboard");
  await page.keyboard.press("p");
  await expect(counter(page)).not.toContainText("Renew the parking permit");
  await page.keyboard.press("d");
  await expect(page.getByRole("button", { name: "3 served" })).toBeVisible();
  await page.keyboard.press("n");
  await expect(page.getByRole("dialog", { name: "Take a number" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"]) {
  test(`nothing is wider than the screen, and all of it is accessible in the ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const check = async (what) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), what).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${what}, ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
    };
    await check("the counter");
    for (const [name, button] of [
      ["the machine", "Take a number: add a task"],
      ["the line", "7 waiting"],
      ["the spike", "2 served"],
      ["the account", "About this trial"],
    ]) {
      await page.getByRole("button", { name: button }).click();
      await page.waitForTimeout(1200);
      await check(name);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
  });
}
