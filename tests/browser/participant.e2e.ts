import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { test } from "./participant-fixtures";

const fixture = readFileSync("src/modules/submissions/fixtures/clean.pdf");

async function trackArrivalMount(page: Page) {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('#home[data-loaded="false"]')) {
        document.documentElement.dataset.arrivalMounted = "true";
      }
    }).observe(document, {
      attributes: true,
      attributeFilter: ["data-loaded"],
      childList: true,
      subtree: true,
    });
  });
}

test("returning home skips the cinematic intro until the document is reloaded", async ({
  page,
}) => {
  await page.route("**/rise.mp4", (route) => route.abort());
  await trackArrivalMount(page);

  const documentElement = page.locator("html");
  const portalLogo = page.getByRole("link", { name: "InnoFusion 4.0" });
  const landingLogo = page.getByRole("link", { name: "InnoFusion 4.0 home" });
  const skipIntro = page.getByRole("button", { name: "Skip intro" });

  for (const route of ["/sign-in", "/sign-up", "/domains"]) {
    await page.goto(route);
    await portalLogo.click();
    await expect(page).toHaveURL(/\/$/);
    await expect(landingLogo).toBeVisible();
    await expect(documentElement).not.toHaveAttribute(
      "data-arrival-mounted",
      "true",
    );
  }

  await page.goBack();
  await expect(page).toHaveURL(/\/domains$/);
  await page.goForward();
  await expect(landingLogo).toBeVisible();
  await expect(documentElement).not.toHaveAttribute(
    "data-arrival-mounted",
    "true",
  );

  await landingLogo.click();
  await expect(page).toHaveURL(/\/#home$/);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(skipIntro).toBeVisible();
  await skipIntro.click();
  await expect(skipIntro).toBeHidden();

  const header = page.locator(".site-header");
  const signIn = header.locator(".header-sign-in");
  if (await signIn.isVisible()) {
    await signIn.click();
  } else {
    await header.getByRole("button", { name: "Menu" }).click();
    await page
      .getByRole("dialog", { name: "Navigation" })
      .getByRole("link", { name: "Sign in", exact: true })
      .click();
  }
  await expect(page).toHaveURL(/\/sign-in$/);
  await portalLogo.click();
  await expect(landingLogo).toBeVisible();
  await expect(skipIntro).toBeHidden();
});

test("restoring the cached homepage dismisses an in-progress cinematic intro", async ({
  page,
}) => {
  await page.route("**/rise.mp4", (route) => route.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const skipIntro = page.getByRole("button", { name: "Skip intro" });
  await expect(skipIntro).toBeVisible();

  await page.evaluate(() => {
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: false }),
    );
  });
  await expect(skipIntro).toBeVisible();
  await page.evaluate(() => {
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    );
  });
  await expect(skipIntro).toBeHidden({ timeout: 1000 });
  await expect(
    page.getByRole("link", { name: "InnoFusion 4.0 home" }),
  ).toBeVisible();
});

test("landing registration links reach the account forms and catalogue", async ({
  page,
}) => {
  await page.route("**/rise.mp4", (route) => route.abort());
  await trackArrivalMount(page);
  const initialResponse = await page.goto("/#registration", {
    waitUntil: "domcontentloaded",
  });
  expect(initialResponse?.ok()).toBe(true);
  expect(await initialResponse?.text()).not.toContain('data-loaded="false"');
  await expect(page.getByRole("button", { name: "Skip intro" })).toBeHidden();
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-arrival-mounted",
    "true",
  );

  const registration = page.getByRole("region", {
    name: "Registration",
    exact: true,
  });
  await registration.getByRole("link", { name: "Create an account" }).click();
  await expect(page).toHaveURL(/\/sign-up$/);
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-arrival-mounted",
    "true",
  );
  await expect(
    page.getByRole("heading", { name: "Create your account" }),
  ).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();

  await page.goto("/#registration");
  await registration.getByRole("link", { name: "Browse challenges" }).click();
  await expect(page).toHaveURL(/\/domains$/);
  await expect(
    page.getByRole("heading", { name: "Find your challenge." }),
  ).toBeVisible();
});

test("mobile reduced-motion visitors can use the main landing interactions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "InnoFusion 4.0", level: 1 }),
  ).toBeVisible();
  await expect(page.locator("#home")).toHaveAttribute("data-loaded", "true");
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.click();
  const navigation = page.getByRole("dialog", { name: "Navigation" });
  await navigation.getByRole("link", { name: "Tracks" }).click();
  await expect(navigation).toBeHidden();
  const tracks = page.locator("#tracks");
  await tracks.getByRole("button", { name: "Next discipline" }).click();
  await expect(
    tracks.getByRole("heading", { name: "Blockchain & Web3" }),
  ).toBeVisible();
  await tracks
    .getByRole("button", { name: "Explore Blockchain & Web3" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Blockchain & Web3" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  const prize = page.getByRole("button", { name: /^First place/ });
  await prize.click();
  await expect(prize).toHaveAttribute("aria-expanded", "true");
  const faq = page.getByRole("button", {
    name: "Is participation individual or team-based?",
  });
  await faq.click();
  await expect(
    page.getByText(
      "Teams can have up to four members, including the team leader.",
    ),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

async function register(
  page: Page,
  name: string,
  email: string,
  route = "/sign-up",
) {
  await page.goto(route);
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(randomUUID());
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/team(?:#.*)?$/);
}

test("leader and teammate finish a direct upload and see the scanner verdict", async ({
  browser,
  page,
  participantEmails,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/domains");
  await page.getByRole("button", { name: /Campus Sustainability/ }).click();
  await expect(
    page.getByRole("heading", { name: "Track reusable food containers" }),
  ).toBeVisible();
  await expect(page.getByText("Civic Technology")).toHaveCount(0);

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(`missing-${randomUUID()}@example.com`);
  await page.getByLabel("Password").fill(randomUUID());
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "The email or password is incorrect.",
  );
  await register(page, "Portal Leader", participantEmails.leader);
  await page.getByRole("button", { name: "Create team" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Team name").fill("Browser Test Team");
  await dialog
    .getByLabel("Domain")
    .selectOption({ label: "Campus Sustainability" });
  await dialog.getByRole("button", { name: "Create team" }).click();
  await expect(
    page.getByRole("heading", { name: "Browser Test Team" }),
  ).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Four team slots" }).getByRole("listitem"),
  ).toHaveCount(4);
  await expect(page.getByText("1 of 4 members")).toBeVisible();
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Invite link copied.")).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const invite = new URL(link);
  expect(invite.pathname).toBe("/sign-in");
  expect(invite.search).toBe("");
  expect(invite.hash).toMatch(/^#invite=/);

  const teammateContext = await browser.newContext({ baseURL: invite.origin });
  try {
    const teammate = await teammateContext.newPage();
    await teammate.goto(link);
    const registerLink = `/sign-up${invite.hash}`;
    await expect(
      teammate.getByRole("link", { name: "Create an account" }),
    ).toHaveAttribute("href", registerLink);
    await register(
      teammate,
      "Portal Teammate",
      participantEmails.teammate,
      registerLink,
    );
    await expect(teammate.getByLabel("Invite code or link")).not.toHaveValue(
      "",
    );
    await teammate.getByRole("button", { name: "Join team" }).click();
    await expect(
      teammate.getByRole("heading", { name: "Browser Test Team" }),
    ).toBeVisible();
    await expect(page.getByText("2 of 4 members")).toBeVisible();
    await expect(
      teammate.getByRole("button", { name: "Copy code" }),
    ).toHaveCount(0);
    await teammate.getByRole("link", { name: "Open submission" }).click();
    await expect(
      teammate.getByRole("heading", { name: "Awaiting submission" }),
    ).toBeVisible();

    let failedCompletion: string | null = null;
    let deadlineReported = false;
    let conflictReported = false;
    const refresh = Promise.withResolvers<void>();
    await page.route("**/api/submissions/status?*", async (route) => {
      if (conflictReported) await refresh.promise;
      await route.continue();
    });
    await page.route("**/api/submissions/complete", async (route) => {
      if (failedCompletion === null) {
        failedCompletion = route.request().postData();
        await route.fulfill({
          status: 503,
          json: {
            error: { code: "TEMPORARY", message: "Please retry completion." },
          },
        });
      } else if (!deadlineReported) {
        expect(route.request().postData()).toBe(failedCompletion);
        deadlineReported = true;
        await route.fulfill({
          status: 409,
          json: {
            error: {
              code: "SUBMISSION_DEADLINE_PASSED",
              message: "The submission deadline has passed.",
            },
          },
        });
      } else {
        const response = await route.fetch();
        expect(response.status()).toBe(202);
        conflictReported = true;
        await route.fulfill({
          status: 409,
          json: {
            error: {
              code: "SUBMISSION_EXISTS",
              message: "This team already has a submission.",
            },
          },
        });
      }
    });
    await page.getByRole("link", { name: "Open submission" }).click();
    await page
      .getByLabel("Problem statement")
      .selectOption({ label: "Track reusable food containers" });
    await page.getByLabel("Project title").fill("Reusable campus kits");
    await page.getByLabel("Abstract").fill("Reuse tracking for the cafeteria.");
    await page
      .getByLabel("Description")
      .fill("Measure the return rate over one week.");
    await page.getByLabel("Project file").setInputFiles({
      name: "project.pdf",
      mimeType: "application/pdf",
      buffer: fixture,
    });
    const put = page.waitForRequest(
      (request) =>
        request.method() === "PUT" && new URL(request.url()).port === "9000",
    );
    const sign = page.waitForRequest((request) =>
      request.url().endsWith("/api/submissions/upload-url"),
    );
    await page.getByRole("button", { name: "Upload and submit" }).click();
    const storageRequest = await put;
    expect(await storageRequest.allHeaders()).toMatchObject({
      "content-type": "application/pdf",
      "if-none-match": "*",
    });
    expect((await storageRequest.response())?.ok()).toBe(true);
    expect((await sign).postDataJSON()).toMatchObject({
      sizeBytes: fixture.length,
      mimeType: "application/pdf",
    });
    expect((await sign).postData()?.length).toBeLessThan(500);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Please retry completion.",
    );
    await page.getByRole("button", { name: "Retry finalization" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "The submission deadline has passed.",
    );
    await expect(
      page.getByRole("button", { name: "Retry finalization" }),
    ).toHaveCount(0);
    try {
      await page.getByRole("button", { name: "Upload and submit" }).click();
      await expect(page.getByText("Loading submission status…")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Upload and submit" }),
      ).toHaveCount(0);
    } finally {
      refresh.resolve();
    }
    await expect(page.getByText("Submitted", { exact: true })).toBeVisible({
      timeout: 30_000,
    });
    await expect(teammate.getByText("Submitted", { exact: true })).toBeVisible({
      timeout: 30_000,
    });
    await expect(teammate.getByLabel("Project file")).toHaveCount(0);
  } finally {
    await teammateContext.close();
  }
});

test("paging domains clears the previously selected domain", async ({
  page,
}) => {
  const first = {
    id: "503bd4d1-3d89-4656-a3f1-d63d90654ef1",
    name: "First domain",
    slug: "first-domain",
    description: "The first domain",
  };
  const second = {
    id: "a5a3b423-e38d-418d-9de6-71385c2879c7",
    name: "Second domain",
    slug: "second-domain",
    description: "The second domain",
  };
  await page.route("**/api/domains?*", async (route) => {
    const number = Number(
      new URL(route.request().url()).searchParams.get("page"),
    );
    await route.fulfill({
      json: {
        items: [number === 1 ? first : second],
        page: number,
        limit: 12,
        hasMore: number === 1,
      },
    });
  });
  await page.route("**/api/problems?*", async (route) => {
    await route.fulfill({
      json: { items: [], page: 1, limit: 6, hasMore: false },
    });
  });

  await page.goto("/domains");
  await page.getByRole("button", { name: first.name }).click();
  await expect(page.getByRole("heading", { name: first.name })).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("button", { name: second.name })).toBeVisible();
  await page.getByRole("button", { name: "Previous", exact: true }).click();
  await expect(page.getByRole("button", { name: first.name })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(
    page.getByRole("button", { name: "All domains" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("the search API matches published problems by number, title and description", async ({
  request,
}) => {
  // These distinct phrases each occur in only one field of the published seed.
  for (const [field, q] of [
    ["number", "example-sus-01"],
    ["title", "REUSABLE fOOD"],
    ["description", "RETURN rATES"],
  ]) {
    await test.step(`match the ${field} without regard to case`, async () => {
      const response = await request.get("/api/problems", { params: { q } });
      await expect(response).toBeOK();
      expect(await response.json()).toMatchObject({
        items: [
          {
            referenceCode: "EXAMPLE-SUS-01",
            title: "Track reusable food containers",
          },
        ],
        page: 1,
        hasMore: false,
      });
    });
  }

  // The seed also contains a draft and a published item in a draft domain.
  for (const q of ["REDUCE WATER WASTE", "ACCESSIBLE COMMUNITY"]) {
    const response = await request.get("/api/problems", { params: { q } });
    await expect(response).toBeOK();
    expect(await response.json()).toMatchObject({ items: [], hasMore: false });
  }
});

test("problem cards disclose descriptions and reset paging when searching", async ({
  page,
}) => {
  const domainId = "503bd4d1-3d89-4656-a3f1-d63d90654ef1";
  const first = {
    id: "a5a3b423-e38d-418d-9de6-71385c2879c7",
    domainId,
    title: "Multimodal Industrial Knowledge Intelligence Platform",
    description: "Retrieve relevant equipment maintenance procedures.",
    referenceCode: "AIML-01",
  };
  const last = {
    id: "c08442e6-b54f-4a03-9fb8-ca63c4dd79de",
    domainId,
    title: "Autonomous Agricultural Intelligence and Crop Advisory System",
    description: "Retrieve advice for crop diseases.",
    referenceCode: "AIML-09",
  };
  await page.route("**/api/domains?*", (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: domainId,
            name: "AIML",
            slug: "aiml",
            description: "AI and machine learning challenges.",
          },
        ],
        page: 1,
        limit: 12,
        hasMore: false,
      },
    }),
  );
  await page.route("**/api/problems?*", (route) => {
    const params = new URL(route.request().url()).searchParams;
    const pageNumber = Number(params.get("page"));
    const search = params.get("q");
    const items = [search || pageNumber === 1 ? first : last];
    return route.fulfill({
      json: {
        items,
        page: pageNumber,
        limit: 6,
        hasMore: !search && pageNumber === 1,
      },
    });
  });

  await page.goto("/domains");
  await expect(page.getByRole("heading", { name: first.title })).toBeVisible();
  await expect(page.getByText(first.description)).toHaveCount(0);
  await page.getByRole("button", { name: "Description for AIML-01" }).click();
  await expect(page.getByText(first.description)).toBeVisible();
  await page
    .getByRole("button", { name: "Hide description for AIML-01" })
    .click();
  await expect(page.getByText(first.description)).toHaveCount(0);

  await page.getByRole("button", { name: "More problems" }).click();
  await expect(page.getByText("Page 2", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: last.title })).toBeVisible();
  await page
    .getByRole("searchbox", { name: "Search problem statements" })
    .fill("aiml-01");
  const searchResponse = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === "/api/problems" &&
      url.searchParams.get("q") === "aiml-01"
    );
  });
  await page.getByRole("button", { name: "Search", exact: true }).click();
  expect(new URL((await searchResponse).url()).searchParams.get("page")).toBe(
    "1",
  );
  await expect(page.getByRole("heading", { name: first.title })).toBeVisible();
  await expect(page.getByRole("heading", { name: last.title })).toHaveCount(0);
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(
    page.getByRole("button", { name: "More problems" }),
  ).toBeEnabled();
});
