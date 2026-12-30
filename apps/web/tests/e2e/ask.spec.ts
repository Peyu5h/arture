import { expect, type Page } from "@playwright/test";
import { test } from "./guest";

test("ask arture edits the design through the agent, one undo step", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  await page.goto(`/app/d/e2e-ask-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });

  if (!agentHost) {
    // servers without an agent say so instead of failing silently
    await dock.getByLabel("Message Arture").fill("Spring open day");
    await dock.getByLabel("Message Arture").press("Enter");
    await expect(dock.getByText("Arture is not connected on this server")).toBeVisible();
    expect(errors).toEqual([]);
    return;
  }

  await dock.getByLabel("Message Arture").fill("Spring open day");
  await dock.getByLabel("Message Arture").press("Enter");
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Empty page.")).toHaveCount(0);

  // one card for the whole request: finished work folds, and opens to the steps it took
  const card = dock.getByRole("region", { name: "Add a note" });
  await expect(card.locator("img")).toBeVisible();
  await expect(card.getByRole("listitem")).toHaveCount(0);
  await card.getByRole("button", { name: "Show steps" }).click();
  const steps = card.getByRole("listitem");
  await expect(steps).toHaveText(["Read the page", "Add your words"]);

  // hovering a step outlines the layers it touched on the canvas
  const outlines = page.getByTestId("agent-outlines").locator("div");
  await steps.last().hover();
  await expect(outlines).toHaveCount(2);
  await dock.getByLabel("Message Arture").hover();
  await expect(outlines).toHaveCount(0);

  await dock.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Empty page.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the view goes along when the agent adds a page", async ({ page, request }) => {
  const { agentHost } = await (await request.get("/api/config")).json();
  test.skip(!agentHost, "no agent configured");
  await page.goto("/app?template=night-shift");
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const box = page.getByLabel("Message Arture");
  await box.fill("Put the door times on another page");
  await box.press("Enter");
  const bar = page.getByRole("toolbar", { name: /^Page \d$/ });
  await expect(bar).toHaveAttribute("aria-label", "Page 2", { timeout: 15000 });
  await expect(page.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
  await expect(bar).toHaveAttribute("aria-label", "Page 2");
  await page.getByRole("button", { name: "Undo", exact: true }).last().click();
  await expect(bar).toHaveAttribute("aria-label", "Page 1");
});

test("the agent asks with options and carries the pick into the design", async ({
  page,
  request,
}) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-ask-q-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await dock.getByLabel("Message Arture").fill("Garden party?");
  await dock.getByLabel("Message Arture").press("Enter");
  const card = dock.getByRole("region", { name: "2 quick questions" });
  const box = dock.getByLabel("Message Arture");
  await expect(card.getByText("Suggested")).toBeVisible({ timeout: 15000 });
  await expect(dock.getByText("Waiting for you")).toBeVisible();
  // it stands where the message box was, one question at a time; a number key picks and moves on
  await expect(box).toHaveCount(0);
  await expect(card.getByText("1 of 2")).toBeVisible();
  await card.press("2");
  await expect(card.getByText("2 of 2")).toBeVisible();
  const sendAnswers = card.getByRole("button", { name: "Send" });
  await expect(sendAnswers).toBeDisabled();
  await card.getByRole("button", { name: "Tomorrow" }).click();
  await sendAnswers.click();
  await expect(dock.getByText(/I added your request/)).toBeVisible();
  // the answers read as something you said, and the message box is back
  await expect(card).toHaveCount(0);
  await expect(dock.getByRole("group", { name: "2 quick questions" })).toContainText("Calm");
  await expect(box).toBeVisible();
});

test("a request that says enough gets a design, not a question", async ({ page, request }) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-ask-enough-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  const box = dock.getByLabel("Message Arture");
  await box.fill("Can you make a flyer for our garden party on Sunday at 3 pm in Rose Park?");
  await box.press("Enter");
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
  await expect(dock.getByText("quick questions")).toHaveCount(0);
  await expect(page.getByText("Empty page.")).toHaveCount(0);
});

test("an unreachable agent leaves the editor working", async ({ page, request }) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(`**://${agentHost}/**`, (r) => r.abort());
  await page.goto(`/app/d/e2e-ask-down-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByLabel("Message Arture").fill("Spring open day");
  await page.getByLabel("Message Arture").press("Enter");
  await expect(page.getByText("Cannot reach Arture")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Empty page.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Export", exact: true })).toBeEnabled();
  expect(errors).toEqual([]);
});

test("plain commands run in the chat without the agent", async ({ page, request }) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-ask-l0-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  const box = dock.getByLabel("Message Arture");
  await box.fill("delete it");
  await box.press("Enter");
  await expect(dock.getByText("Select a layer first")).toBeVisible();

  await box.fill("Winter sale");
  await box.press("Enter");
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
  await box.fill("Delete this, please.");
  await box.press("Enter");
  await expect(dock.getByText("Delete", { exact: true })).toBeVisible();
  await expect(page.getByText("Empty page.")).toBeVisible();
  await dock.getByRole("button", { name: "Undo" }).last().click();
  await expect(page.getByText("Empty page.")).toHaveCount(0);
  await expect(dock.getByText("Undone")).toBeVisible();
  await expect(dock.getByText(/I added your request/)).toHaveCount(1);
});

test("deletes wait for approval with before and after previews", async ({ page, request }) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-ask-approve-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  const box = dock.getByLabel("Message Arture");
  await box.fill("Winter sale");
  await box.press("Enter");
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });

  await box.fill("clear the page");
  await box.press("Enter");
  const card = dock.getByRole("region", { name: "Clear the page?" });
  await expect(card.getByText("Delete 2 layers: Note, Rule")).toBeVisible({ timeout: 15000 });
  await expect(card.getByLabel("After preview")).toBeVisible();
  await card.getByRole("button", { name: "Keep as is" }).click();
  await expect(dock.getByText("I kept the page as it was.")).toBeVisible();
  await expect(page.getByText("Empty page.")).toHaveCount(0);

  await expect(dock.getByText("Kept as it was")).toBeVisible();
  await box.fill("clear the page");
  await box.press("Enter");
  await dock
    .getByRole("region", { name: "Clear the page?" })
    .getByRole("button", { name: "Approve" })
    .click({ timeout: 15000 });
  await expect(dock.getByText("I cleared the page.")).toBeVisible();
  await expect(page.getByText("Empty page.")).toBeVisible();
});

test("requests queue while the agent works, and an older one rewinds the rest", async ({
  page,
  request,
}) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  // the answers are held until the list has been looked at, or a fast one empties it first
  let hear = () => {};
  const free = new Promise<void>((r) => {
    hear = r;
  });
  await page.routeWebSocket(/\/agents\//, (ws) => {
    const server = ws.connectToServer();
    let sent = false;
    ws.onMessage((m) => {
      sent ||= String(m).includes("Spring open day");
      server.send(m);
    });
    server.onMessage(async (m) => {
      if (sent) await free;
      ws.send(m);
    });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/app/d/e2e-ask-queue-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  const box = dock.getByLabel("Message Arture");
  const next = dock.getByRole("region", { name: "Up next" });
  for (const t of ["Spring open day", "Doors at ten", "Bring a friend"]) {
    await box.fill(t);
    await box.press("Enter");
  }
  await expect(next.getByRole("listitem")).toHaveText(["Doors at ten", "Bring a friend"]);
  await next.getByRole("button", { name: "Remove “Bring a friend”" }).click();
  await expect(next.getByRole("listitem")).toHaveCount(1);
  hear();

  // the waiting one goes out by itself
  await expect(dock.getByText(/I added your request/)).toHaveCount(2, { timeout: 20000 });
  await expect(next).toHaveCount(0);
  await expect(dock.getByText("Bring a friend")).toHaveCount(0);

  await dock.getByRole("button", { name: "Rewind" }).click();
  await expect(page.getByText("Empty page.")).toBeVisible();
  await expect(dock.getByText("Undone")).toHaveCount(2);
});

test("a request can still be taken back after a reload", async ({ page, request }) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-ask-reload-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  const box = dock.getByLabel("Message Arture");
  const layers = page.getByRole("region", { name: "Layers" }).getByRole("listitem");
  const done = dock.getByText(/I added your request/);
  await box.fill("Spring open day");
  await box.press("Enter");
  await expect(done).toHaveCount(1, { timeout: 15000 });
  const one = await layers.count();
  await box.fill("Doors at ten");
  await box.press("Enter");
  await expect(done).toHaveCount(2, { timeout: 15000 });
  const two = await layers.count();
  expect(two).toBeGreaterThan(one);

  await page.waitForTimeout(500);
  await page.reload();
  await expect(done).toHaveCount(2, { timeout: 15000 });
  await dock.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(layers).toHaveCount(one);
  // it is one step like any other
  await page.keyboard.press("ControlOrMeta+z");
  await expect(layers).toHaveCount(two);

  await page.reload();
  await dock
    .getByRole("button", { name: /^(Rewind|Undo)$/ })
    .first()
    .click();
  await expect(page.getByText("Empty page.")).toBeVisible();
});

test("stopping the agent pauses the queue until you send it on", async ({ page, request }) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-ask-stop-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  const box = dock.getByLabel("Message Arture");
  for (const t of ["Spring open day", "Doors at ten"]) {
    await box.fill(t);
    await box.press("Enter");
  }
  await dock.getByRole("button", { name: "Stop" }).click();
  const next = dock.getByRole("region", { name: "Up next" });
  await next.getByRole("button", { name: "Send now" }).click();
  await expect(next).toHaveCount(0);
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
});

test("try other styles previews four looks and applies one as a single undo step", async ({
  page,
}) => {
  await page.goto("/app?template=night-shift");
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Try other styles" }).first().click();
  const styles = page.getByRole("region", { name: "Try other styles" });
  const options = styles.getByRole("button", { name: /^Use / });
  await expect(options).toHaveCount(4);
  const first = await options.first().getAttribute("aria-label");
  await styles.getByRole("button", { name: "More styles" }).click();
  await expect(options.first()).not.toHaveAttribute("aria-label", first ?? "");
  const undo = page.getByRole("banner").getByRole("button", { name: "Undo" });
  await expect(undo).toBeDisabled();
  await options.nth(2).click();
  await expect(styles).toHaveCount(0);
  await expect(undo).toBeEnabled();
});

async function askForOptions(page: Page, id: string) {
  await page.goto(`/app/d/e2e-${id}-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await dock.getByLabel("Message Arture").fill("Three options for a jazz night poster");
  await dock.getByLabel("Message Arture").press("Enter");
  await dock.getByRole("form").getByRole("button", { name: "Use samples" }).click();
  return { dock, use: dock.getByRole("button", { name: /^Use the .* draft$/ }) };
}

test("asking for options on an empty page drafts three and applies the pick", async ({ page }) => {
  const { dock, use } = await askForOptions(page, "drafts");
  const stage = page.getByRole("region", { name: "Draft on the canvas" });
  // three designers at once, each on a page of its own; yours stays empty until you pick
  await expect(dock.getByRole("button", { name: /^Show .* on the canvas$/ })).toHaveCount(3);
  await expect(use).toHaveCount(3, { timeout: 20000 });
  await expect(page.getByText("Empty page.")).toBeVisible();
  // one at a time large on the canvas, from the panel or from there
  await dock.getByRole("button", { name: "Show Drawn by hand on the canvas" }).click();
  await expect(stage.getByText("Drawn by hand")).toBeVisible();
  await stage.getByRole("button", { name: "Next draft" }).click();
  await expect(stage.getByText("Giant words")).toBeVisible();
  // three more come beside these
  await dock.getByRole("button", { name: "Three more ideas" }).click();
  await expect(use).toHaveCount(6, { timeout: 20000 });
  await expect(use.last()).toHaveAccessibleName("Use the Quiet page draft");
  await dock.getByRole("button", { name: "Use the One photo draft" }).click();
  await expect(stage).toHaveCount(0);
  await expect(use).toHaveCount(0);
  await expect(dock.getByText("Used the One photo draft")).toBeVisible();
  await expect(page.getByText("Empty page.")).toHaveCount(0);
  // the design is called what was asked for
  await expect(page.getByLabel("Design title")).toHaveValue("A jazz night poster");
  await page.getByRole("banner").getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Empty page.")).toBeVisible();
});

test("a draft that fails goes on by itself once, then waits to be tried again", async ({
  page,
}) => {
  const broken = { "Giant words": 1, "One photo": Number.POSITIVE_INFINITY };
  await page.route(/\/draft\?/, (r) => {
    const { name } = r.request().postDataJSON().direction as { name: keyof typeof broken };
    // each breaks on its third step
    const steps = JSON.stringify(r.request().postDataJSON().messages).split("toolCallId").length;
    if (steps < 3 || !broken[name]) return r.continue();
    broken[name]--;
    return r.fulfill({ status: 500, body: "down" });
  });
  const { dock, use } = await askForOptions(page, "draft-fails");
  // the others do not wait for it
  await expect(use).toHaveCount(2, { timeout: 20000 });
  const again = dock.getByRole("button", { name: "Try the One photo draft again" });
  await expect(again).toBeVisible();
  broken["One photo"] = 0;
  await again.click();
  await expect(use).toHaveCount(3, { timeout: 20000 });
  await expect(dock.getByRole("button", { name: "Three more ideas" })).toBeVisible();
});

test("arture waits in the open and calls nobody until asked", async ({ page }) => {
  const calls: string[] = [];
  page.on("request", (r) => {
    if (/api\/(config|agent|auth\/sign-in)|agents\//.test(r.url())) calls.push(r.url());
  });
  await page.goto(`/app/d/e2e-quiet-${Date.now()}`);
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await expect(dock.getByText("What are we making?")).toBeVisible();
  await expect(dock.getByLabel("Message Arture")).toBeEnabled();
  await page.waitForTimeout(1500);
  expect(calls).toEqual([]);
});

test("a run goes on behind another panel and is still there after a reload", async ({
  page,
  request,
}) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-behind-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await dock.getByLabel("Message Arture").fill("Spring open day");
  await dock.getByLabel("Message Arture").press("Enter");
  await page.getByRole("button", { name: "Photos", exact: true }).click();
  await expect(dock).toBeHidden();
  await expect(page.getByText("Empty page.")).toHaveCount(0, { timeout: 15000 });
  await page.getByRole("button", { name: "Ask Arture" }).first().click();
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
  // the conversation is there again after a reload
  await page.reload();
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
  // also when it was asked for before the answer had ended
  await page.route("**/get-messages*", async (route) => {
    const response = await route.fetch();
    const stored = (await response.json()) as { parts: { type: string }[] }[];
    const last = stored.at(-1)!;
    last.parts = last.parts.filter((p) => p.type !== "text");
    await route.fulfill({ response, json: stored });
  });
  await page.reload();
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
});

// an open dock waiting for a prompt should not spend every frame on its mascot
test("an idle dock settles instead of animating forever", async ({ page }) => {
  await page.goto(`/app/d/e2e-idle-${Date.now()}`);
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await expect(dock).toBeVisible();
  await page.waitForTimeout(11_000);
  // the observer is called once for each frame that moved something
  const frames = await dock.evaluate(async (el) => {
    let n = 0;
    const mo = new MutationObserver(() => {
      n++;
    });
    mo.observe(el, { subtree: true, attributes: true });
    await new Promise((r) => setTimeout(r, 3000));
    mo.disconnect();
    return n;
  });
  // a blink or two is fine; a bob is 180 of them
  expect(frames).toBeLessThan(60);
});

test("a brand read from a logo goes along with new designs", async ({ page, request }) => {
  const { agentHost } = await (await request.get("/api/config")).json();
  await page.goto("/app");
  await page.getByRole("button", { name: "Brand kit" }).click();
  const kit = page.getByRole("dialog", { name: "Brand kit" });
  const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100"><path d="M10 90 50 10l40 80Z" fill="#0f4c3a"/><path d="M100 30h180v40H100Z" fill="#f2b705"/></svg>`;
  await kit
    .getByLabel("Logo file")
    .setInputFiles({ name: "northline.svg", mimeType: "image/svg+xml", buffer: Buffer.from(logo) });
  await expect(kit.getByAltText("Your logo")).toBeVisible();
  await expect(kit.getByLabel("Brand colour 1", { exact: true })).toHaveValue("#f2b705");
  await expect(kit.getByLabel("Brand colour 2", { exact: true })).toHaveValue("#0f4c3a");
  await kit.getByLabel("Brand name").fill("Northline");
  await page.keyboard.press("Escape");
  await expect(kit).toHaveCount(0);
  test.skip(!agentHost, "no agent configured");

  const sent: string[] = [];
  page.on("websocket", (w) => w.on("framesent", (f) => sent.push(String(f.payload))));
  await page.goto(`/app/d/e2e-brand-${Date.now()}`);
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await dock.getByLabel("Message Arture").fill("Spring open day");
  await dock.getByLabel("Message Arture").press("Enter");
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15_000 });
  expect(sent.join()).toContain("#f2b705, #0f4c3a");
  // told to the model, not to the person
  await expect(dock.getByText(/THEIR BRAND/)).toHaveCount(0);
});
