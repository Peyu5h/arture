import { write } from "@arture/pdf/write";
import { expect, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { fullDisk } from "./full-disk";
import {
  at,
  count,
  drag,
  openPdf,
  PAGE,
  sample,
  save,
  says,
  texts,
  thumb,
  tool,
  upload,
} from "./pdf-kit";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test("files are put together, and pages moved, turned and taken out", async ({ page }) => {
  await openPdf(page, [
    upload("Lease.pdf", await sample(["one", "two", "three"])),
    upload("Broken.pdf", Buffer.from("%PDF-1.7 and nothing else")),
    upload("Notes.pdf", await sample(["four"])),
    { name: "stamp.png", mimeType: "image/png", buffer: PNG },
  ]);
  await count(page, "5 pages");
  await expect(page.getByText("Broken.pdf could not be read")).toBeVisible();
  await expect(page.getByLabel("PDF title")).toHaveValue("Lease");
  await thumb(page, 3).click();
  await page.keyboard.press("Alt+ArrowUp");
  await page.keyboard.press("Alt+ArrowUp");
  await page.getByRole("button", { name: "Turn page right" }).click();
  await thumb(page, 5).click();
  await page.keyboard.press("Delete");
  await count(page, "4 pages");
  const { name, bytes } = await save(page);
  expect(name).toBe("Lease.pdf");
  expect(await says(bytes)).toEqual([
    { text: "three", turn: 90 },
    { text: "one", turn: 0 },
    { text: "two", turn: 0 },
    { text: "four", turn: 0 },
  ]);
  await page.getByRole("button", { name: "Undo" }).click();
  await count(page, "5 pages");
});

test("a line is changed in place, and the old words are not in the file", async ({ page }) => {
  await openPdf(page, [upload("Letter.pdf", await sample(["Rent is due in May", "second"]))]);
  await count(page, "2 pages");
  const line = await at(page, 120, 55);
  const editor = page.locator(".ProseMirror");
  const change = async () => {
    await tool(page, "Change text");
    await page.mouse.click(line.x, line.y);
    await expect(editor).toHaveText("Rent is due in May");
  };
  // a line that is left as it was stays a part of the page
  const undo = page.getByRole("button", { name: "Undo" });
  await change();
  await page.keyboard.press("Escape");
  await expect(editor).toBeHidden();
  await expect(undo).toBeDisabled();
  await change();
  await page.keyboard.press("End");
  for (let i = 0; i < 3; i++) await page.keyboard.press("Backspace");
  await page.keyboard.type("June");
  await page.keyboard.press("Escape");
  expect(await texts((await save(page)).bytes)).toEqual(["Rent is due in June", "second"]);
  await page.reload();
  await count(page, "2 pages");
  expect(await texts((await save(page)).bytes)).toEqual(["Rent is due in June", "second"]);
});

test("what is hidden for good is gone, and the rest can still be found", async ({ page }) => {
  const file = await sample(["Name Asha"], (p) =>
    p.drawText("Account 4471 is hers", { x: 60, y: 300 }),
  );
  await openPdf(page, [upload("Letter.pdf", file)]);
  await count(page, "1 page");
  await tool(page, "Hide for good");
  // over the number alone
  await drag(page, [138, 180], [170, 206]);
  await expect(page.getByRole("heading", { name: "Hidden for good" })).toBeVisible();
  const { bytes } = await save(page);
  const [text] = await texts(bytes);
  expect(text).toBe("Name Asha Account is hers");
});

test("words are marked, copied and found", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openPdf(page, [upload("Book.pdf", await sample(["The first oak", "The second oak"]))]);
  await count(page, "2 pages");
  await drag(page, [61, 55], [175, 55]);
  const bar = page.getByRole("toolbar", { name: "Chosen words" });
  await bar.getByRole("button", { name: "Copy" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("The first oak");
  await bar.getByRole("button", { name: "Highlight" }).click();
  await expect(bar).toBeHidden();
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();

  await page.keyboard.press("Control+f");
  await page.getByLabel("Find in the file").fill("OAK");
  await expect(page.getByRole("status")).toHaveText("1 of 2");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("2 of 2");
  await expect(page.getByRole("complementary", { name: "Find" })).toContainText("Page 2");
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Pages of the file")).toBeFocused();
  await page.getByRole("button", { name: "Pages", exact: true }).click();
  await expect(thumb(page, 2)).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Contents", exact: true }).click();
  await expect(page.getByText("This file has no table of contents.")).toBeVisible();
});

test("a form is filled in, signed and made a part of the page", async ({ page }) => {
  const doc = await PDFDocument.load(await sample(["Booking"]));
  const form = doc.getForm();
  const [first] = doc.getPages();
  form.createTextField("name").addToPage(first!, { x: 60, y: 380, width: 200, height: 20 });
  form.createCheckBox("lunch").addToPage(first!, { x: 60, y: 340, width: 16, height: 16 });
  const room = form.createDropdown("room");
  room.addOptions(["Small", "Large"]);
  room.addToPage(first!, { x: 60, y: 300, width: 100, height: 20 });
  await openPdf(page, [upload("Form.pdf", await doc.save())]);
  await page.getByLabel("name", { exact: true }).fill("Asha Rao");
  await page.getByLabel("lunch").check();
  await page.getByLabel("room").selectOption("Large");

  await tool(page, "Sign");
  const signing = page.getByRole("dialog", { name: "Your signature" });
  await signing.getByRole("tab", { name: "Type" }).click();
  await signing.getByRole("textbox", { name: "Your name" }).fill("A. Rao");
  await signing.getByRole("button", { name: "Sign", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Signature" })).toBeVisible();

  const kept = await PDFDocument.load((await save(page)).bytes);
  expect(kept.getForm().getTextField("name").getText()).toBe("Asha Rao");
  expect(kept.getForm().getCheckBox("lunch").isChecked()).toBe(true);
  expect(kept.getForm().getDropdown("room").getSelected()).toEqual(["Large"]);
  const { bytes } = await save(page, () => page.getByLabel("Make the form a part").check());
  expect((await PDFDocument.load(bytes)).getForm().getFields()).toHaveLength(0);
  const [text] = await texts(bytes);
  for (const word of ["Booking", "Asha Rao", "Large", "A. Rao"]) expect(text).toContain(word);

  // the signature is offered again
  await page.reload();
  await count(page, "1 page");
  await tool(page, "Sign");
  await expect(signing.getByRole("button", { name: "Use A. Rao" })).toBeVisible();
});

test("a protected file asks for its password, and one can be set", async ({ page }) => {
  const closed = await write({
    files: new Map([["a", await sample(["private"])]]),
    sheets: [{ w: 400, h: 500, from: { file: "a", page: 0, turn: 0, gone: [], strings: 0 } }],
    title: "Closed",
    password: "right",
  });
  await openPdf(page, [upload("Closed.pdf", closed)]);
  const asking = page.getByRole("dialog", { name: "This file needs a password" });
  await asking.getByLabel("Password").fill("wrong");
  await page.keyboard.press("Enter");
  await expect(asking.getByRole("alert")).toBeVisible();
  await asking.getByLabel("Password").fill("right");
  await page.keyboard.press("Enter");
  await count(page, "1 page");
  expect(await texts((await save(page)).bytes)).toEqual(["private"]);
  const { bytes } = await save(page, () => page.getByLabel("Password").fill("new"));
  await expect(says(bytes)).rejects.toThrow(/password/i);
  expect(await says(bytes, "new")).toEqual([{ text: "private", turn: 0 }]);
});

test("a watermark and numbers go on every page, and a file is split", async ({ page }) => {
  await openPdf(page, [upload("Book.pdf", await sample(["one", "two", "three"]))]);
  await count(page, "3 pages");
  await page.getByLabel("Page numbers").check();
  await page.getByLabel("Watermark", { exact: true }).check();
  await page.getByLabel("Watermark text").fill("Proof");
  await page.keyboard.press("Enter");
  const { name, bytes } = await save(page, () => page.getByLabel("Pages in each file").fill("2"));
  expect(name).toBe("Book.zip");
  const files = Object.entries(unzipSync(bytes));
  expect(files.map(([n]) => n)).toEqual(["Book-1.pdf", "Book-2.pdf"]);
  expect(await texts(files[0]![1])).toEqual(["one Proof 1 of 3", "two Proof 2 of 3"]);
  expect(await texts(files[1]![1])).toEqual(["three Proof 3 of 3"]);

  const pictures = await save(page, async () => {
    await page.getByRole("radio", { name: "PNG" }).click();
    await page.getByRole("textbox", { name: "Pages", exact: true }).fill("2-3");
  });
  const shots = unzipSync(pictures.bytes);
  expect(Object.keys(shots)).toEqual(["Book-2.png", "Book-3.png"]);
  expect(strFromU8(shots["Book-2.png"]!.slice(1, 4))).toBe("PNG");
});

test("a file open in two tabs is the same in both", async ({ page, context }) => {
  await openPdf(page, [upload("two.pdf", await sample(["First page", "Second page"]))]);
  await count(page, "2 pages");
  const other = await context.newPage();
  await other.goto(page.url());
  await count(other, "2 pages");
  await page.bringToFront();
  await thumb(page, 2).click();
  await page.keyboard.press("Delete");
  await count(page, "1 page");
  await count(other, "1 page");
});

test("a page turned while the disk is full is kept in the end", async ({ page }) => {
  const disk = await fullDisk(page);
  await openPdf(page, [upload("two.pdf", await sample(["First page", "Second page"]))]);
  await count(page, "2 pages");
  await disk.fill();
  await thumb(page, 2).click();
  await page.keyboard.press("Delete");
  await count(page, "1 page");
  await disk.recovers();
  await count(page, "1 page");
});

test("margins are trimmed, edges pulled in, and the saved file is cut the same", async ({
  page,
}) => {
  await openPdf(page, [upload("two.pdf", await sample(["First page", "Second page"]))]);
  await count(page, "2 pages");
  await page.keyboard.press("c");
  const bar = page.getByRole("toolbar", { name: "Crop" });
  await bar.getByRole("button", { name: "Trim margins" }).click();
  const top = page.getByRole("button", { name: /^Top edge/ });
  await expect(top).not.toHaveAccessibleName("Top edge, 0 points cut");
  const cut = Number((await top.getAttribute("aria-label"))!.match(/\d+/)![0]);
  await top.press("ArrowUp");
  await expect(top).toHaveAccessibleName(`Top edge, ${cut - 2} points cut`);
  await bar.getByRole("radio", { name: "All pages" }).click();
  await bar.getByRole("button", { name: "Crop", exact: true }).click();
  await expect(bar).toHaveCount(0);
  const file = await PDFDocument.load((await save(page)).bytes);
  for (const p of file.getPages()) {
    const { width, height } = p.getCropBox();
    expect(width).toBeLessThan(260);
    expect(height).toBeLessThan(90);
  }
  // what is found is where it is seen, and the whole page comes back
  await page.keyboard.press("c");
  await bar.getByRole("button", { name: "Whole page" }).click();
  const whole = await PDFDocument.load((await save(page)).bytes);
  expect(whole.getPage(0).getCropBox().width).toBe(PAGE.w);
  expect(whole.getPage(1).getCropBox().width).toBeLessThan(260);
});

test("a cropped page is turned with its cut", async ({ page }) => {
  await openPdf(page, [upload("one.pdf", await sample(["Only page"]))]);
  await count(page, "1 page");
  await page.keyboard.press("c");
  const left = page.getByRole("button", { name: /^Left edge/ });
  for (let i = 0; i < 2; i++) await left.press("Shift+ArrowRight");
  await page.getByRole("button", { name: "Crop", exact: true }).click();
  await page.keyboard.press("Control+]");
  const file = await PDFDocument.load((await save(page)).bytes);
  expect(file.getPage(0).getCropBox()).toMatchObject({ x: 40, width: PAGE.w - 40 });
  expect(file.getPage(0).getRotation().angle).toBe(90);
  expect((await texts((await save(page)).bytes)).join(" ")).toContain("Only page");
});

test("a file that is easy to send keeps its words and is much lighter", async ({ page }) => {
  await page.goto("/app");
  const noisy = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(2400, 1800);
    const ctx = canvas.getContext("2d")!;
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = `hsl(${(i * 7) % 360} 60% 50%)`;
      ctx.fillRect((i * 733) % 2400, (i * 397) % 1800, 60, 40);
    }
    const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 1 });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return btoa(bytes.reduce((s, b) => s + String.fromCharCode(b), ""));
  });
  const doc = await PDFDocument.load(await sample(["With a picture"]));
  const photo = await doc.embedJpg(noisy);
  doc.getPage(0).drawImage(photo, { x: 50, y: 50, width: 300, height: 225 });
  const heavy = await doc.save();
  await openPdf(page, [upload("heavy.pdf", heavy)]);
  await count(page, "1 page");
  const light = () => page.getByRole("radio", { name: "Easy to send" }).click();
  const { bytes } = await save(page, light);
  expect(bytes.length).toBeLessThan(heavy.length / 3);
  expect((await texts(bytes)).join(" ")).toContain("With a picture");
});
