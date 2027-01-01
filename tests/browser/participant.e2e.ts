import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { test } from "./participant-fixtures";
import { portalEntryPointsOpen } from "../../src/lib/portal-access";

const fixture = readFileSync("src/modules/submissions/fixtures/clean.pdf");

async function trackArrivalMount(page: Page) {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (
        document.documentElement.hasAttribute("data-arrival-pending") ||
        document.querySelector('#home[data-loaded="false"]')
      ) {
        document.documentElement.dataset.arrivalMounted = "true";
      }
    }).observe(document, {
      attributes: true,
      attributeFilter: ["data-arrival-pending", "data-loaded"],
      childList: true,
      subtree: true,
    });
  });
}

test("returning home and reloading skip the cinematic intro", async ({
  page,
}) => {
  test.skip(
    !portalEntryPointsOpen,
    "Participant pages are temporarily closed.",
  );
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
  await expect(page.locator("#home")).toHaveAttribute(
    "data-quality",
    /^(hd|portrait)$/,
  );
  await expect(skipIntro).toBeHidden();
  await expect(documentElement).not.toHaveAttribute(
    "data-arrival-mounted",
    "true",
  );

  await page.goto("/sign-in");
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

async function configureDesktopHero(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 8 });
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
    const disableSmoothScroll = () => {
      document.documentElement?.style.setProperty(
        "scroll-behavior",
        "auto",
        "important",
      );
    };
    disableSmoothScroll();
    document.addEventListener("readystatechange", disableSmoothScroll, {
      once: true,
    });
  });
}

test("returning to the hero loads its landscape layers after a deep link", async ({
  page,
}) => {
  await configureDesktopHero(page);
  let releasePoster = () => {};
  const posterGate = new Promise<void>((resolve) => {
    releasePoster = resolve;
  });
  await page.route("**/hd/183.jpg", async (route) => {
    await posterGate;
    await route.continue();
  });
  await page.goto("/#timeline", { waitUntil: "domcontentloaded" });
  const hero = page.locator("#home");
  await expect(hero).toHaveAttribute("data-paused", "");
  releasePoster();

  const poster = hero.locator("img[data-poster]");
  await expect
    .poll(() =>
      poster.evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.waitForTimeout(500);
  const plate = hero.locator('[data-layer="plate"] img');
  await expect(plate).not.toHaveAttribute("src", /plate\.webp$/);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(hero).not.toHaveAttribute("data-paused", "");
  await expect(hero).not.toHaveAttribute("data-light-motion", "");
  await expect
    .poll(() => plate.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
});

test("enabling motion defers landscape layers until the hero returns", async ({
  page,
}) => {
  await configureDesktopHero(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#timeline");
  const hero = page.locator("#home");
  const requestedLayers = hero.locator("[data-layer] img[src]");
  await expect(hero).toHaveAttribute("data-quality", "hd");
  await expect(hero).toHaveAttribute("data-paused", "");
  await expect(requestedLayers).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("#timeline").scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await expect(hero).toHaveAttribute("data-paused", "");
  await expect(requestedLayers).toHaveCount(0);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(hero).not.toHaveAttribute("data-paused", "");
  await expect(requestedLayers).toHaveCount(3);
  await expect
    .poll(() =>
      requestedLayers.evaluateAll((images) =>
        images.every(
          (image) =>
            image instanceof HTMLImageElement && image.naturalWidth > 0,
        ),
      ),
    )
    .toBe(true);
});

test("returning home renders the arrival script without React script warnings", async ({
  page,
}) => {
  test.skip(
    !portalEntryPointsOpen,
    "Participant pages are temporarily closed.",
  );
  const warnings: string[] = [];
  page.on("console", (message) => {
    if (/script tag|hydration|did not match/i.test(message.text()))
      warnings.push(message.text());
  });
  await page.goto("/sign-in");
  await page.getByRole("link", { name: "InnoFusion 4.0", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#home")).toHaveAttribute(
    "data-quality",
    /^(hd|portrait)$/,
  );
  await expect
    .poll(() =>
      page.evaluate(() =>
        Array.from(document.scripts).some(
          (script) =>
            script.type === "text/plain" &&
            script.textContent?.includes("data-arrival-pending"),
        ),
      ),
    )
    .toBe(true);
  expect(warnings).toEqual([]);
});

test("a fresh homepage paints the loader before hydration", async ({
  page,
}) => {
  let releaseScripts = () => {};
  const scriptGate = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });
  await page.route("**/_next/**/*.js", async (route) => {
    await scriptGate;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.locator("html")).toHaveAttribute(
      "data-arrival-pending",
      "",
    );
    await expect(
      page.getByRole("status", { name: "Loading InnoFusion" }),
    ).toBeVisible();
    await expect(page.locator("[data-hero-stage]")).toHaveCSS(
      "content-visibility",
      "hidden",
    );
  } finally {
    releaseScripts();
  }
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-arrival-pending",
    "",
  );
});

test("the loader reaches 100% before unlocking even when the movie stalls", async ({
  page,
}) => {
  await page.route("**/rise.mp4", () => {
    // Hold the response open so the intro has to use its image fallback.
  });
  await page.addInitScript(() => {
    const observed = new Set<string>();
    new MutationObserver(() => {
      const home = document.getElementById("home");
      const value = home?.querySelector("#loader span")?.textContent;
      if (home?.dataset.loaded === "false" && value) observed.add(value);
      if (home?.hasAttribute("data-settled") && observed.size > 0) {
        home.dataset.observedProgress = [...observed].join(",");
      }
    }).observe(document, {
      childList: true,
      attributes: true,
      attributeFilter: ["data-loaded", "data-settled"],
      subtree: true,
    });
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const hero = page.locator("#home");
  await expect(hero).toHaveAttribute("data-observed-progress", /100%$/);
  const progress =
    (await hero.getAttribute("data-observed-progress"))
      ?.split(",")
      .map((value) => Number.parseInt(value, 10)) ?? [];
  expect(progress.length).toBeGreaterThan(10);
  expect(progress).toEqual(progress.toSorted((a, b) => a - b));
  await expect(page.getByRole("button", { name: "Skip intro" })).toBeHidden();
  await expect(
    page.getByRole("link", { name: "InnoFusion 4.0 home" }),
  ).toBeVisible();
});

test("the registration notice has no actions and direct participant routes are closed", async ({
  page,
}) => {
  test.skip(portalEntryPointsOpen, "Participant pages are open.");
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
  await expect(page.locator("#home")).toHaveAttribute(
    "data-quality",
    /^(hd|portrait)$/,
  );

  const registration = page.getByRole("region", {
    name: "Registration",
    exact: true,
  });
  await expect(registration.getByText("Starting soon")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Register\b/ })).toHaveCount(
    0,
  );
  await expect(page.getByRole("link", { name: /^Register\b/ })).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("banner")
    .getByRole("button", { name: /^Menu\b/ })
    .click();
  const menu = page.getByRole("dialog", { name: "Navigation" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("button", { name: /^Register\b/ })).toHaveCount(
    0,
  );
  await expect(menu.getByRole("link", { name: /^Register\b/ })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();

  const portalLinks = page.locator(
    'a:is([href="/sign-in"], [href="/sign-up"], [href="/domains"], [href="/submission"])',
  );
  await expect(portalLinks).toHaveCount(0);
  for (const path of [
    "/sign-in",
    "/sign-up",
    "/domains",
    "/dashboard",
    "/team",
    "/submission",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/#registration$/);
    await expect(page.locator("#registration")).toContainText("Starting soon");
    await expect(page.getByLabel("Password", { exact: true })).toHaveCount(0);
  }
});

test("the landing chapters cover an ultrawide viewport", async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1080 });
  await page.goto("/#timeline");

  const dimensions = await page
    .locator(".event-experience main > .chapter")
    .evaluateAll((chapters) =>
      chapters.map((chapter) => {
        const { left, right } = chapter.getBoundingClientRect();
        return { left, right };
      }),
    );
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect(dimensions).toHaveLength(5);
  for (const chapter of dimensions)
    expect(chapter).toEqual({ left: 0, right: width });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    width,
  );
});

test("the navigation dialog closes at the desktop breakpoint", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/#timeline");
  const primary = page.locator('header nav[aria-label="Primary"]');
  const menu = page.getByRole("dialog", { name: "Navigation" });
  await expect(primary).toBeHidden();
  await page
    .getByRole("banner")
    .getByRole("button", { name: /^Menu\b/ })
    .click();
  await expect(menu).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(menu).toBeVisible();
  await expect(primary).toBeHidden();
  await page.setViewportSize({ width: 1281, height: 900 });
  await expect(menu).toBeHidden();
  await expect(primary).toBeVisible();
});

test("the hero keeps its vertical framing while the wordmark and details settle", async ({
  page,
}) => {
  await configureDesktopHero(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#tracks");
  await page.getByRole("link", { name: "InnoFusion 4.0 home" }).click();
  await expect(page).toHaveURL(/\/#home$/);
  const hero = page.locator("#home");
  await expect(hero).toHaveAttribute("data-quality", "portrait");

  async function pose(progress: number, detailsOpacity: string | RegExp) {
    await hero.evaluate((element, progress) => {
      const stage = element.querySelector<HTMLElement>("[data-hero-stage]");
      if (!stage) throw new Error("The hero stage is missing");
      const travel = (element as HTMLElement).offsetHeight - stage.offsetHeight;
      window.scrollTo({ top: travel * progress, behavior: "instant" });
    }, progress);
    await expect(hero).not.toHaveAttribute("data-paused", "");
    await expect(hero.locator("[data-hero-copy]").first()).toHaveCSS(
      "opacity",
      detailsOpacity,
    );
    return hero.evaluate((element) => {
      const stage = element.querySelector("[data-hero-stage]");
      const frame = stage?.querySelector("video")?.parentElement;
      const title = stage?.querySelector("h1");
      const courier = stage?.querySelector("[data-hero-courier]");
      if (!stage || !frame || !title || !courier)
        throw new Error("The hero is incomplete");
      const titleBounds = title.getBoundingClientRect();
      return {
        titleCenter: titleBounds.left + titleBounds.width / 2,
        y: new DOMMatrixReadOnly(getComputedStyle(frame).transform).m42,
        top: stage.getBoundingClientRect().top,
        scale: Number(getComputedStyle(title).scale),
        courier: Number(getComputedStyle(courier).opacity),
      };
    });
  }

  const start = await pose(0, "0");
  const opening = hero.locator("[data-hero-opening]");
  await expect(opening.getByText("30 hours", { exact: true })).toBeInViewport();
  await expect(
    opening.getByText("India’s Premier Software and Hardware Hackathon"),
  ).toBeInViewport();
  await expect(
    opening.getByRole("link", { name: "Join Discord" }),
  ).toBeInViewport();
  await expect(
    opening.getByText("Registration starting soon"),
  ).toBeInViewport();
  await pose(0.17, /^0\.\d*[1-9]\d*$/);
  const courier = hero.locator("[data-hero-courier]");
  await expect(courier).toBeVisible();
  await expect(courier).toHaveCSS("opacity", "1");
  const end = await pose(0.285, "1");
  expect(end.top).toBeCloseTo(start.top);
  expect(end.y).toBeCloseTo(start.y);
  expect(end.titleCenter).toBeCloseTo(start.titleCenter, 0);
  expect(end.scale).toBeGreaterThan(start.scale);
  expect(end.courier).toBe(1);
});

test("the Hall book keeps its desktop size on short laptop viewports", async ({
  page,
}) => {
  await configureDesktopHero(page);
  await page.goto("/#about");
  const hall = page.locator("#hall");
  await expect(hall.locator(".bookFrames img")).toBeVisible();
  const widths: number[] = [];
  for (const height of [701, 699, 600]) {
    await page.setViewportSize({ width: 1366, height });
    await expect(page.locator("html")).toHaveCSS("scrollbar-width", "none");
    const width = await hall
      .locator(".bookSpace")
      .evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).width),
      );
    expect(width).toBeGreaterThan(500);
    widths.push(width);
    const before = await page.evaluate(() => scrollY);
    await page.keyboard.press("ArrowDown");
    await expect
      .poll(() => page.evaluate(() => scrollY))
      .toBeGreaterThan(before);
  }
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(2);
  await page.goto("/unavailable-page");
  await expect(page.locator("html")).toHaveCSS("scrollbar-width", "auto");
});

test("the landscape book cap follows the Hall's effective padding", async ({
  page,
}) => {
  await configureDesktopHero(page);
  await page.setViewportSize({ width: 2800, height: 500 });
  await page.goto("/#about");
  await expect(page.locator("#hall .bookFrames img")).toBeVisible();
  for (const height of [500, 460]) {
    await page.setViewportSize({ width: 2800, height });
    const geometry = await page.locator(".bookSpace").evaluate((element) => {
      const content = element.closest(".hallContent");
      if (!content) throw new Error("The Hall layout is missing");
      const layout = getComputedStyle(content);
      const artwork = getComputedStyle(element);
      const availableHeight =
        content.clientHeight -
        Number.parseFloat(layout.paddingTop) -
        Number.parseFloat(layout.paddingBottom);
      return {
        width: Number.parseFloat(artwork.width),
        height: Number.parseFloat(artwork.height),
        availableHeight,
      };
    });
    expect(geometry.width).toBeCloseTo((geometry.availableHeight * 16) / 9, 0);
    expect(geometry.height).toBeCloseTo(geometry.availableHeight, 0);
  }
});

test("the phone Hall animates its story and reverses the book as you scroll back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/#about", { waitUntil: "domcontentloaded" });

  const hall = page.locator("#hall");
  const stage = hall.locator(".hallStage");
  const book = hall.locator(".bookFrames");
  const reading = hall.locator(".reading");
  await expect(book.locator("img")).toBeVisible();
  await expect(stage).toHaveCSS("position", "sticky");

  const scrollHall = (progress: number) =>
    hall.evaluate((section, progress) => {
      const stage = section.querySelector<HTMLElement>(".hallStage");
      if (!stage) throw new Error("The Hall stage is missing");
      const travel = section.offsetHeight - stage.offsetHeight;
      window.scrollTo({
        top:
          section.getBoundingClientRect().top +
          window.scrollY +
          travel * progress,
        behavior: "instant",
      });
    }, progress);

  const artwork = hall.locator(".bookSpace");
  await expect(artwork).toHaveCSS("animation-name", "none");
  await expect(artwork).toHaveCSS("translate", "none");
  await page.evaluate(() => document.fonts.ready);
  await hall.evaluate((section) => {
    const boundary = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: boundary - 16, behavior: "instant" });
  });
  const crossing = page.locator("[data-interior]");
  await expect(crossing).toHaveCSS("opacity", "1");
  await expect(crossing).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
  let anchoredTop: number | undefined;
  const depths: number[] = [];
  for (const progress of [0.02, 0.07, 0.1, 0.14, 0.19, 0.24, 0.34, 0.5]) {
    await scrollHall(progress);
    const { top, depth, y } = await artwork.evaluate((element) => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
      return {
        top: element.getBoundingClientRect().top,
        depth: matrix.m43,
        y: matrix.m42,
      };
    });
    anchoredTop ??= top;
    expect(top).toBeCloseTo(anchoredTop, 0);
    expect(y).toBe(0);
    depths.push(depth);
  }
  expect(depths[0]).toBe(0);
  expect(depths.at(-1)).toBeCloseTo(36);

  const heading = reading.locator(".heading");
  await scrollHall(0.1);
  await expect(heading).toHaveCSS("opacity", "0");
  await scrollHall(0.34);
  await expect(heading).toHaveCSS("opacity", "1");
  await scrollHall(0.58);
  await expect(book).toHaveAttribute("data-frame", /^1[3-5][0-9]$/);
  await scrollHall(0.75);
  await expect(reading.locator("article > p").last()).toHaveCSS("opacity", "1");
  await scrollHall(0.97);
  await expect(book).toHaveAttribute("data-frame", "240");
  await expect(hall.getByText("Let imagination")).toHaveCount(0);
  await scrollHall(1);
  await expect(
    page.getByRole("heading", { name: "The Seven Magical Disciplines" }),
  ).toBeInViewport({ ratio: 0.3 });
  await scrollHall(0.34);
  await expect(heading).toHaveCSS("opacity", "1");
  await scrollHall(0.58);
  await expect(book).toHaveAttribute("data-frame", /^1[3-5][0-9]$/);
});

test("the timeline light traces the curve forward and back on both layouts", async ({
  page,
}) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#timeline");
    await page.addStyleTag({
      content: "html { scroll-behavior: auto !important; }",
    });
    const route = page.locator("[data-timeline-route]");
    const light = route.locator("[data-timeline-light]");
    const firstTrace = route.locator("[data-timeline-trace]").first();
    await expect
      .poll(() => firstTrace.evaluate((path) => path.style.strokeDashoffset))
      .not.toBe("");

    const scrollToProgress = (progress: number) =>
      route.evaluate((element, amount) => {
        const { top, height } = element.getBoundingClientRect();
        const start = window.scrollY + top - window.innerHeight * 0.75;
        window.scrollTo({
          top: start + (height + window.innerHeight * 0.27) * amount,
          behavior: "instant",
        });
      }, progress);

    const litMarkers = route.locator("[data-timeline-marker][data-lit]");
    await expect(async () => {
      await scrollToProgress(0.32);
      await expect(litMarkers).toHaveCount(2, { timeout: 500 });
    }).toPass();
    await expect(light).toBeVisible();
    await expect(light).toHaveCSS("border-radius", "50%");
    await expect(firstTrace).toHaveCSS("stroke-dashoffset", "0px");
    await expect(firstTrace).toHaveCSS("stroke", "rgb(128, 190, 255)");

    await scrollToProgress(0.1015);
    await expect(litMarkers).toHaveCount(1);
    await expect
      .poll(() =>
        firstTrace.evaluate((path) =>
          Number.parseFloat(getComputedStyle(path).strokeDashoffset),
        ),
      )
      .toBeCloseTo(0.5, 1);
    const smoke = route.locator("[data-timeline-smoke] [data-smoke-puff]");
    await expect(smoke.first()).toHaveCSS("mask-image", /wand-smoke\.webp/);
    await expect
      .poll(() =>
        light.evaluate((element) => {
          const tip = element.getBoundingClientRect();
          const marker = element.parentElement
            ?.querySelector("[data-timeline-marker]")
            ?.getBoundingClientRect();
          if (!marker) return Infinity;
          return Math.hypot(
            tip.x + tip.width / 2 - marker.x - marker.width / 2,
            tip.y + tip.height / 2 - marker.y - marker.height / 2,
          );
        }),
      )
      .toBeLessThan(5);

    const firstPuff = await smoke.first().elementHandle();
    await expect
      .poll(() => firstPuff.evaluate((puff) => puff.isConnected))
      .toBe(false);
    await expect(smoke.first()).toBeVisible();
    await scrollToProgress(1.15);
    await expect(light).toBeHidden();
    await expect(smoke).toHaveCount(0);
  }
});

test("the wand tracks the pointer and gives way to modal controls", async ({
  page,
}) => {
  await page.goto("/#tracks");
  const wand = page.locator("[data-wand-cursor]");
  const explore = page
    .locator("#tracks")
    .getByRole("button", { name: /^Explore / });
  await explore.scrollIntoViewIfNeeded();
  await expect(async () => {
    await explore.hover();
    await expect(wand).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(explore).toHaveCSS("cursor", "none");
  await expect(wand.locator("span").last()).toHaveCSS("border-radius", "50%");
  const sound = page.locator(".theme-music-toggle");
  await sound.hover();
  await expect(wand).toBeVisible();
  expect(
    await wand.evaluate((element) => {
      const music = document.querySelector(".theme-music");
      return (
        music !== null &&
        Number(getComputedStyle(element).zIndex) >
          Number(getComputedStyle(music).zIndex)
      );
    }),
  ).toBe(true);
  const smoke = page.locator("[data-wand-smoke] [data-smoke-puff]");
  const { x, y } = await explore.evaluate((element) => {
    const { x, y } = element.getBoundingClientRect();
    return { x, y };
  });
  await page.mouse.move(Math.round(x), Math.round(y));
  await expect
    .poll(() =>
      wand.evaluate((element) => {
        const position = element.getBoundingClientRect();
        return [position.x, position.y];
      }),
    )
    .toEqual([Math.round(x), Math.round(y)]);
  await expect(smoke.first()).toHaveCSS("mask-image", /wand-smoke\.webp/);
  await expect(smoke).toHaveCount(0);

  await explore.click();
  await expect(page.locator("#discipline")).toBeVisible();
  await expect(wand).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(wand).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(wand).toBeHidden();
});

test("theme music retries on first scroll and stays paused after the sound toggle is used", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    let activated = false;
    const activate = () => {
      activated = true;
    };
    window.addEventListener("keydown", activate, { capture: true, once: true });
    window.addEventListener("click", activate, { capture: true, once: true });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this instanceof HTMLAudioElement) {
        const root = document.documentElement;
        root.dataset.audioAttempts = String(
          Number(root.dataset.audioAttempts ?? 0) + 1,
        );
        if (!activated) {
          return Promise.reject(
            new DOMException("Autoplay blocked", "NotAllowedError"),
          );
        }
      }
      return play.call(this);
    };
  });
  await page.goto("/");
  const documentElement = page.locator("html");
  const playMusic = page.getByRole("button", { name: "Play theme music" });
  const pauseMusic = page.getByRole("button", { name: "Pause theme music" });
  await expect(documentElement).toHaveAttribute("data-audio-attempts", "1");
  await expect(playMusic).toBeVisible();
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 180);
  await expect(documentElement).toHaveAttribute("data-audio-attempts", "2");
  await expect(playMusic).toBeVisible();

  await page.keyboard.press("PageDown");
  await expect(pauseMusic).toBeVisible();
  await pauseMusic.click();
  await expect(playMusic).toBeVisible();
  await page.mouse.wheel(0, 180);
  await page.keyboard.press("PageDown");
  await expect(documentElement).toHaveAttribute("data-audio-attempts", "3");
  await expect(playMusic).toBeVisible();

  await playMusic.click();
  await expect(pauseMusic).toBeVisible();
  await expect(documentElement).toHaveAttribute("data-audio-attempts", "4");
});

test("a failed manual music start disables automatic retries", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    let attempts = 0;
    HTMLMediaElement.prototype.play = function () {
      if (this instanceof HTMLAudioElement) {
        document.documentElement.dataset.audioAttempts = String(++attempts);
        if (attempts <= 2) {
          return Promise.reject(
            new DOMException("Playback blocked", "NotAllowedError"),
          );
        }
      }
      return play.call(this);
    };
  });
  await page.goto("/");
  const documentElement = page.locator("html");
  const playMusic = page.getByRole("button", { name: "Play theme music" });
  await expect(documentElement).toHaveAttribute("data-audio-attempts", "1");
  await playMusic.click();
  await expect(documentElement).toHaveAttribute("data-audio-attempts", "2");

  await playMusic.blur();
  await page.keyboard.press("PageDown");
  await expect(documentElement).toHaveAttribute("data-audio-attempts", "2");
  await playMusic.click();
  await expect(
    page.getByRole("button", { name: "Pause theme music" }),
  ).toBeVisible();
  await expect(documentElement).toHaveAttribute("data-audio-attempts", "3");
});

test("the visible disciplines automatically rotate through all seven in order", async ({
  page,
}) => {
  await page.goto("/#tracks");
  await expect(page.locator("#home")).toHaveAttribute(
    "data-quality",
    /^(hd|portrait)$/,
  );
  await page.addStyleTag({
    content: "html { scroll-behavior: auto !important; }",
  });
  const exhibit = page.locator("#tracks .exhibit");
  await expect(async () => {
    await exhibit.evaluate((element) =>
      element.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await expect(exhibit).toBeInViewport({ ratio: 0.4, timeout: 750 });
  }).toPass();
  const heading = exhibit.locator(".trackInfo h3");
  for (const name of [
    "AIML",
    "Cybersecurity",
    "Blockchain",
    "Robotics & IoT",
    "Product and SaaS Innovation",
    "Cloud, DevOps & DevEx",
    "Open Innovation",
    "AIML",
  ]) {
    await expect(heading).toHaveText(name, { timeout: 5000 });
  }
  const announcement = exhibit.locator('[aria-live="polite"]');
  await expect(announcement).toBeEmpty();

  await exhibit.getByRole("button", { name: "Explore AIML" }).click();
  const details = page.getByRole("dialog", { name: "AIML" });
  await expect(details).toBeVisible();
  await page.waitForTimeout(2700);
  await expect(details).toBeVisible();
  await expect(heading).toHaveText("AIML");
  await page.keyboard.press("Escape");
  await exhibit.getByRole("button", { name: "02 Cybersecurity" }).click();
  await expect(announcement).toContainText("Cybersecurity");
});

test("the Grounds map unfurls and rolls shut around the UEM venue", async ({
  page,
}) => {
  await page.goto("/#venue");
  const grounds = page.getByRole("region", {
    name: "The Enchanted Grounds of UEM",
  });
  const paper = grounds.locator("[data-grounds-paper]");
  const seal = grounds.getByRole("button", {
    name: "UEM Kolkata venue information",
  });
  const edge = () =>
    grounds.evaluate((element) =>
      element.style.getPropertyValue("--grounds-edge"),
    );
  await expect.poll(edge).toBe("0%");
  await expect(seal).toBeVisible();
  await expect(seal).not.toHaveAttribute("inert", "");
  await page.addStyleTag({
    content: "html { scroll-behavior: auto !important; }",
  });

  const scrollToProgress = (progress: number) =>
    grounds.evaluate((element, amount) => {
      const stage = element.querySelector<HTMLElement>("[data-grounds-stage]");
      if (!stage) throw new Error("Grounds stage is missing");
      const { top, height } = element.getBoundingClientRect();
      window.scrollTo({
        top: scrollY + top + (height - stage.offsetHeight) * amount,
        behavior: "instant",
      });
    }, progress);

  await scrollToProgress(0.02);
  await expect.poll(edge).toBe("50%");
  await expect(paper.locator("button")).toHaveAttribute("inert", "");
  await scrollToProgress(0.19);
  await expect
    .poll(async () => Number.parseFloat(await edge()))
    .toBeCloseTo(25, 0);
  await expect(paper.locator("button")).toHaveAttribute("inert", "");
  await scrollToProgress(0.435);
  await expect.poll(edge).toBe("0%");
  await expect(seal).not.toHaveAttribute("inert", "");
  await expect(seal).toBeInViewport();

  const map = paper.getByRole("img", { name: /Karigari Bhawan/ });
  await expect(map).toHaveAttribute("src", /uem-new-town\.webp$/);
  await expect
    .poll(() => map.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  const bounds = await paper.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return {
      x,
      y,
      width,
      height,
      center: document.documentElement.clientWidth / 2,
    };
  });
  const headingBottom = await grounds
    .getByRole("heading", { name: "The Enchanted Grounds of UEM" })
    .evaluate((heading) => heading.getBoundingClientRect().bottom);
  expect(bounds.x + bounds.width / 2).toBeCloseTo(bounds.center, 0);
  expect(headingBottom).toBeLessThan(bounds.y);
  await page.mouse.click(
    bounds.x + bounds.width * 0.364,
    bounds.y + bounds.height * 0.672,
  );
  const venue = page.getByRole("dialog", { name: "UEM Kolkata" });
  await expect(venue).toBeVisible();
  await expect(
    venue.getByRole("link", { name: /Directions to UEM Kolkata/ }),
  ).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps\//);
  await page.keyboard.press("Escape");
  await expect(venue).toBeHidden();

  await grounds.getByRole("link", { name: "View full map" }).click();
  const atlas = page.getByRole("dialog", { name: "UEM New Town" });
  await expect(atlas).toBeVisible();
  await atlas.getByRole("button", { name: "Zoom in" }).click();
  await expect(atlas.getByText("150%", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(atlas).toBeHidden();
  await scrollToProgress(0.81);
  await expect
    .poll(async () => Number.parseFloat(await edge()))
    .toBeCloseTo(25, 0);
  await expect(paper.locator("button")).toHaveAttribute("inert", "");
  await scrollToProgress(0.99);
  await expect.poll(edge).toBe("50%");
  await scrollToProgress(0.435);
  await expect.poll(edge).toBe("0%");
  await expect(seal).not.toHaveAttribute("inert", "");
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
  const opening = page.locator("[data-hero-opening]");
  await expect(opening.getByText("Registration starting soon")).toBeVisible();
  await expect(
    opening.getByRole("link", { name: "Join Discord" }),
  ).toHaveAttribute("href", "https://discord.gg/aUFb7Cg8s");
  const menu = page
    .getByRole("banner")
    .getByRole("button", { name: /^Menu\b/ });
  await menu.click();
  const navigation = page.getByRole("dialog", { name: "Navigation" });
  await navigation.getByRole("link", { name: "Tracks" }).click();
  await expect(navigation).toBeHidden();
  const tracks = page.getByRole("region", {
    name: "The Seven Magical Disciplines",
  });
  const choices = tracks.getByRole("group", { name: "Select discipline" });
  await expect(choices.getByRole("button")).toHaveCount(7);
  await tracks.getByRole("button", { name: "Previous discipline" }).click();
  await expect(
    tracks.getByRole("heading", { name: "Open Innovation" }),
  ).toBeVisible();
  await expect(tracks.getByText("07 / 07")).toBeVisible();
  await tracks.getByRole("button", { name: "Next discipline" }).click();
  await expect(tracks.getByRole("heading", { name: "AIML" })).toBeVisible();
  await choices.getByRole("button", { name: "02 Cybersecurity" }).click();
  await expect(
    tracks.getByRole("heading", { name: "Cybersecurity" }),
  ).toBeVisible();
  await expect(tracks.getByText(/Obsidian Wolf/)).toBeVisible();
  const wolf = tracks.locator('[data-familiar="wolf"]');
  await expect(wolf).toBeVisible();
  await expect(wolf.locator("span")).toHaveCSS(
    "background-image",
    /\/wolf\.webp/,
  );
  const ward = tracks.locator('.relic img[src$="/track6.webp"]');
  await expect(ward).toBeVisible();
  await expect
    .poll(() => ward.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  await tracks.getByRole("button", { name: "Explore Cybersecurity" }).click();
  const wardDetails = page.getByRole("dialog", { name: "Cybersecurity" });
  await expect(wardDetails).toBeVisible();
  await expect(
    wardDetails.getByText("Secure Systems & Digital Trust"),
  ).toBeVisible();
  await expect(wardDetails.getByText("Risk reduction")).toBeVisible();
  await page.keyboard.press("Escape");
  await choices.getByRole("button", { name: "04 Robotics & IoT" }).click();
  await expect(tracks.getByText(/Crystal Stag/)).toBeVisible();
  await expect(tracks.locator('[data-familiar="stag"]')).toBeVisible();
  await expect(wolf).toHaveCount(0);
  const timeline = page.getByRole("region", { name: "The Enchanted Timeline" });
  const milestones = timeline.getByRole("list", { name: "Event milestones" });
  await expect(milestones.getByRole("listitem")).toHaveCount(5);
  await expect(milestones.locator("[data-timeline-marker]")).toHaveCount(5);
  const registrationOpening = milestones.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: "Registration Opens" }),
  });
  await expect(registrationOpening).toHaveCSS("opacity", "1");
  await expect(milestones.getByRole("listitem").nth(1)).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(milestones.locator("time")).toHaveText([
    "5 January 2027",
    "31 January 2027",
    "15 March 2027",
    "10 March 2027",
    "24 June 2027",
    "24 July 2027",
    "25 July 2027",
  ]);
  await expect(milestones.locator("[data-timeline-trace]")).toHaveCount(5);
  await expect(timeline.locator("[data-timeline-light]")).toBeHidden();
  const prize = page.getByRole("button", { name: /^First place/ });
  await prize.click();
  await expect(prize).toHaveAttribute("aria-expanded", "true");
  const second = page.getByRole("button", { name: /^Second place/ });
  const third = page.getByRole("button", { name: /^Third place/ });
  await second.click();
  await expect(second).toHaveAttribute("aria-expanded", "true");
  await expect(prize).toHaveAttribute("aria-expanded", "false");
  await expect(second.locator('[data-familiar="wolf"]')).toBeVisible();
  await third.click();
  await expect(third).toHaveAttribute("aria-expanded", "true");
  await expect(second).toHaveAttribute("aria-expanded", "false");
  await expect(third.locator('[data-familiar="stag"]')).toBeVisible();
  await third.click();
  await expect(third).toHaveAttribute("aria-expanded", "false");
  const grounds = page.getByRole("region", {
    name: "The Enchanted Grounds of UEM",
  });
  await grounds
    .getByRole("button", { name: "UEM Kolkata venue information" })
    .click();
  const venue = page.getByRole("dialog", { name: "UEM Kolkata" });
  await expect(venue).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(venue).toBeHidden();
  const faq = page.locator("#faq");
  await expect(faq.getByRole("button")).toHaveCount(14);
  await faq
    .getByRole("button", { name: "Are cross-institutional teams allowed?" })
    .click();
  await expect(
    faq.getByText(
      "Yes! Cross-institutional teams are absolutely welcome. Form your squad with warriors from different colleges and universities.",
    ),
  ).toBeVisible();
  await expect(
    tracks.getByText("Problem statements will be published soon."),
  ).toBeVisible();
  const footer = page.getByRole("contentinfo");
  const organizer = footer.locator("p").filter({
    hasText: "Institute of Engineering & Management, Kolkata",
  });
  await expect(organizer).toBeVisible();
  expect(await organizer.innerText()).toBe(
    "Institute of Engineering & Management, Kolkata\n(School of University of Engineering and Management, Kolkata)",
  );
  const contacts = footer.locator("#team");
  for (const [name, phone] of [
    ["Srija Majumdar", "9875662755"],
    ["Prajukta Saha", "9874136787"],
    ["Anish Dey", "9038920169"],
    ["Pritim Mondal", "8372011419"],
  ]) {
    const contact = contacts.locator("p").filter({ hasText: name });
    await expect(contact.getByRole("link", { name: phone })).toHaveAttribute(
      "href",
      `tel:+91${phone}`,
    );
  }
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
  test.skip(
    !portalEntryPointsOpen,
    "Participant pages are temporarily closed.",
  );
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
    await page.getByLabel("Idea title").fill("Reusable campus kits");
    await page.getByLabel("Abstract").fill("Reuse tracking for the cafeteria.");
    await page
      .getByLabel("Description")
      .fill("Measure the return rate over one week.");
    await page.getByLabel("Idea file").setInputFiles({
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
    await expect(teammate.getByLabel("Idea file")).toHaveCount(0);
  } finally {
    await teammateContext.close();
  }
});

test("paging domains clears the previously selected domain", async ({
  page,
}) => {
  test.skip(
    !portalEntryPointsOpen,
    "Participant pages are temporarily closed.",
  );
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
  test.skip(
    !portalEntryPointsOpen,
    "Participant pages are temporarily closed.",
  );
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
  test.skip(
    !portalEntryPointsOpen,
    "Participant pages are temporarily closed.",
  );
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
