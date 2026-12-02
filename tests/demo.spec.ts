import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

function metric(page: Page, label: string) {
  return page.getByRole("region", { name: "Verification metrics" }).locator("article").filter({ has: page.getByText(label, { exact: true }) });
}

async function checkWidth(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
}

for (const width of [375, 390]) {
  test(`employee correction, HR update and CSV at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const browserErrors: string[] = [];
    page.on("pageerror", error => browserErrors.push(error.message));
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Is your family covered/ })).toBeVisible();
    await expect(page.getByText("78 of 100 people", { exact: false })).toBeVisible();
    await checkWidth(page);
    await page.getByRole("link", { name: "Verify my details" }).click();
    await expect(page.getByRole("heading", { name: "Find your demo profile" })).toBeVisible();
    const demoId = page.getByLabel("Demo employee ID");
    await page.getByRole("button", { name: "Open profile" }).click();
    await expect(page.getByText("Enter a demo employee ID, such as NV-079.")).toBeVisible();
    await demoId.fill("NV-999");
    await page.getByRole("button", { name: "Open profile" }).click();
    await expect(page.getByText(/No demo profile matches that ID/)).toBeVisible();
    await demoId.fill(width === 375 ? "nv 079" : " NV079 ");
    await demoId.press("Enter");
    await expect(page.getByRole("heading", { name: "Hi, Demo Employee 079." })).toBeVisible();
    await checkWidth(page);
    await page.getByRole("button", { name: "Check my health cover" }).click();
    await expect(page.getByLabel("Employee ID")).toHaveValue("NV-079");
    await expect(page.getByLabel("Employee ID")).toHaveAttribute("readonly", "");
    await expect(page.getByLabel("Department")).toHaveAttribute("readonly", "");
    await expect(page.getByLabel("Full name")).toHaveValue("Demo Employee 079");
    await expect(page.getByLabel("Date of birth", { exact: true })).toHaveValue("1988-08-12");
    await checkWidth(page);
    await page.getByLabel("Full name").fill("");
    await page.getByLabel("Date of birth", { exact: true }).fill("2099-01-01");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Enter a full name.")).toBeVisible();
    await expect(page.getByText("Enter a date between 1900 and today.")).toBeVisible();
    await page.getByLabel("Full name").fill("Demo Employee 079");
    await page.getByLabel("Date of birth", { exact: true }).fill("1988-08-21");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Add missing dependent" }).click();
    await page.getByRole("button", { name: "Save dependent" }).click();
    await expect(page.getByText("Enter a full name.")).toBeVisible();
    await expect(page.getByText("Enter a valid date of birth.")).toBeVisible();
    await page.getByLabel("Dependent full name").fill("Demo Dependent 079-2");
    await page.getByLabel("Dependent date of birth").fill("2016-03-04");
    await page.getByRole("button", { name: "Save dependent" }).click();
    await checkWidth(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Added for review", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Submit verification" })).toBeDisabled();
    await checkWidth(page);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Submit verification" }).click();
    await expect(page.getByRole("heading", { name: "You're verified!" })).toBeVisible();
    await expect(page.getByText("79%", { exact: true })).toBeVisible();
    await checkWidth(page);
    await page.getByRole("link", { name: "HR dashboard" }).click();
    await expect(metric(page, "Verified employees")).toContainText("79");
    await expect(metric(page, "Pending verification")).toContainText("21");
    await expect(metric(page, "Verified with changes")).toContainText("15");
    await expect(page.getByRole("button", { name: "Export full renewal file" })).toBeDisabled();
    await checkWidth(page);
    await page.reload();
    await expect(metric(page, "Verified employees")).toContainText("79");
    await page.getByRole("searchbox").fill("NV-079");
    await page.getByRole("button", { name: /View details for/ }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText("1988-08-21", { exact: true })).toBeVisible();
    await expect(drawer.getByText("Demo Dependent 079-2", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Close employee details" }).click();

    const downloaded = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export verified records" }).click();
    const download = await downloaded;
    const csv = await readFile((await download.path())!, "utf8");
    expect(download.suggestedFilename()).toBe("nova-verify-verified-records.csv");
    expect(csv).toContain('"NV-079","NV-079","Demo Employee 079","1988-08-21"');
    expect(csv).toMatch(/"Demo Dependent 079-2","2016-03-04","Child".*"ADDITION_REVIEW"/);
    expect(browserErrors).toEqual([]);
  });
}

test("baseline dashboard, no-change resubmission, department filters and reset", async ({ page }) => {
  await page.goto("/hr");
  await expect(metric(page, "Total employees")).toContainText("100");
  await expect(metric(page, "Verified employees")).toContainText("78");
  await expect(metric(page, "Verified without changes")).toContainText("64");
  await expect(metric(page, "Verified with changes")).toContainText("14");
  await expect(metric(page, "Pending verification")).toContainText("22");
  await page.getByLabel("Filter by department").selectOption("Finance");
  await page.getByLabel("Filter by verification status").selectOption("PENDING");
  await expect(page.getByText(/Showing .* of .* employees/)).toBeVisible();
  await expect(page.locator("tbody tr").first()).toContainText("Finance");
  await expect(page.locator("tbody tr").first()).toContainText("Pending");

  for (let repetition = 0; repetition < 2; repetition++) {
    await page.goto("/verify/NV-080");
    await page.getByRole("button", { name: "Check my health cover" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Submit verification" }).click();
    await expect(page.getByRole("heading", { name: "You're verified!" })).toBeVisible();
  }
  await page.goto("/hr");
  await expect(metric(page, "Verified employees")).toContainText("79");
  await expect(metric(page, "Verified without changes")).toContainText("65");
  await expect(metric(page, "Verified with changes")).toContainText("14");
  await page.getByRole("button", { name: "Reset demo data" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Reset demo data" }).click();
  await expect(metric(page, "Verified employees")).toContainText("78");
});

test("incomplete dependent blocks review and a confirmed removal reaches HR", async ({ page }) => {
  await page.goto("/verify/NV-081");
  await page.getByRole("button", { name: "Check my health cover" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Demo Dependent 081-1" })).toContainText("Enter a valid date of birth.");
  await page.getByRole("button", { name: "Edit Demo Dependent 081-1" }).click();
  await page.getByLabel("Dependent date of birth").fill("1985-06-14");
  await page.getByRole("button", { name: "Save dependent" }).click();
  await expect(page.getByText(/Spouse · 14 Jun 1985/)).toBeVisible();
  await page.getByRole("button", { name: /Request removal of/ }).click();
  await page.getByRole("button", { name: "Confirm removal request" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Removal requested", { exact: true })).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Submit verification" }).click();
  await page.goto("/hr");
  await page.getByRole("searchbox").fill("NV-081");
  await page.getByRole("button", { name: /View details for/ }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("Removal requested", { exact: true })).toBeVisible();
  await expect(drawer.getByText("Demo Dependent 081-1", { exact: true })).toBeVisible();
});
