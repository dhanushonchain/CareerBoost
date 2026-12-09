import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});

try {
  const page = await browser.newPage();
  await page.goto(process.env.SMOKE_BASE_URL ?? "http://localhost:3000", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Use a sample resume" }).click();
  await page.getByRole("button", { name: "Analyze resume" }).click();
  await page.getByRole("heading", { name: "A profile built from evidence" }).waitFor();
  if (process.env.SMOKE_REQUIRE_GEMINI) {
    assert.ok(await page.getByText("Gemini extraction").count());
    assert.ok(await page.getByText("Gemini roadmap").count());
  }
  assert.equal(await page.locator(".role-card").count(), 8);
  assert.ok(await page.getByText("B.Tech in Computer Science", { exact: false }).count());
  assert.ok(await page.locator(".skillgraph svg").count());
  if (process.env.CAREERBOOST_SCREENSHOT) {
    await page.screenshot({ path: process.env.CAREERBOOST_SCREENSHOT, fullPage: true });
  }
  await page.getByRole("button", { name: "Practice for this role" }).click();
  await page.getByRole("heading", { name: "Question 1 of 5" }).waitFor();
  if (process.env.SMOKE_REQUIRE_GEMINI) {
    assert.ok(await page.getByText("Gemini questions", { exact: false }).count());
  }
  await page.locator("#answer").fill("I am not sure yet.");
  await page.getByRole("button", { name: "Submit answer" }).click();
  await page.getByText("SkillAssess feedback", { exact: false }).waitFor();
  if (process.env.SMOKE_REQUIRE_GEMINI) {
    assert.ok(await page.getByText("Gemini evaluation", { exact: false }).count());
  }
  assert.ok(await page.getByRole("heading", { name: "What to learn next" }).count());
  await page.getByRole("button", { name: "Next question" }).click();
  await page.getByRole("heading", { name: "Question 2 of 5" }).waitFor();
  if (!process.env.SMOKE_REQUIRE_GEMINI) {
    assert.ok(await page.getByText("What is", { exact: false }).count());
  }
  await page.getByRole("button", { name: "Clear my data" }).click();
  await page.locator(".role-card").first().waitFor({ state: "detached" });
  assert.equal(await page.locator(".role-card").count(), 0);
  if (process.env.CAREERBOOST_TEST_PDF) {
    await page.locator('input[type="file"]').setInputFiles(process.env.CAREERBOOST_TEST_PDF);
    await page.getByRole("button", { name: "Analyze resume" }).click();
    await page.getByRole("heading", { name: "A profile built from evidence" }).waitFor();
    assert.equal(await page.locator(".role-card").count(), 8);
  }
  console.log(
    "Browser smoke passed: text" +
      (process.env.CAREERBOOST_TEST_PDF ? " + PDF" : "") +
      " → analysis → roles → interview → feedback → clear",
  );
} finally {
  await browser.close();
}
