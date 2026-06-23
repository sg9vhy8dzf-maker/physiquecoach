import { chromium, devices } from "playwright";

const baseUrl = process.env.QA_BASE_URL ?? "http://localhost:3000";
const routes = [
  "/dashboard",
  "/food",
  "/food/add",
  "/progress",
  "/training",
  "/cardio",
  "/reports",
  "/weekly-check-in",
  "/settings",
  "/sign-in"
];

async function inspectRoute(browser, route) {
  const context = await browser.newContext({
    ...devices["iPhone 13"]
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const requestFailures = [];

  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  page.on("requestfailed", (request) => {
    requestFailures.push(
      `${request.method()} ${request.url()} :: ${request.failure()?.errorText ?? "Unknown failure"}`
    );
  });

  try {
    const response = await page.goto(`${baseUrl}${route}`, {
      waitUntil: "commit",
      timeout: 30000
    });

    await page.waitForSelector("body", { timeout: 10000 });
    await page.waitForTimeout(600);

    const bodyText = await page.locator("body").innerText();
    const heading = (await page.locator("h1").first().textContent())?.trim() ?? null;
    const navLabels = await page.locator("nav a span").allTextContents();
    const formCount = await page.locator("form").count();

    const routeResult = {
      route,
      status: response?.status() ?? null,
      heading,
      navLabels,
      formCount,
      consoleErrors,
      requestFailures,
      checks: {
        hasBottomNav: navLabels.join("|") === "Dashboard|Food|Progress|Training|Reports"
      }
    };

    if (route === "/dashboard") {
      routeResult.checks.hasCaloriePacing = bodyText.includes("Calorie pacing");
      routeResult.checks.hasWarnings = bodyText.includes("Coaching warnings");
      routeResult.checks.hasMacroCard = bodyText.includes("Calories") && bodyText.includes("Protein");
      routeResult.checks.serviceWorkers = await page.evaluate(async () => {
        if (!("serviceWorker" in navigator)) {
          return -1;
        }

        return (await navigator.serviceWorker.getRegistrations()).length;
      });
    }

    if (route === "/food") {
      routeResult.checks.hasMealCards = ["Breakfast", "Lunch", "Dinner", "Snacks"].every((label) =>
        bodyText.includes(label)
      );
      routeResult.checks.hasMockFood =
        bodyText.includes("Egg white oats bowl") || bodyText.includes("No entries yet.");
    }

    if (route === "/food/add") {
      routeResult.checks.hasQuickAddForm = bodyText.includes("Quick add food");
    }

    if (route === "/progress") {
      routeResult.checks.hasPhotoGrid = (await page.locator("img").count()) >= 3;
      routeResult.checks.hasWeighInCard = bodyText.includes("Latest weigh-in");
    }

    if (route === "/training") {
      routeResult.checks.hasTrainingForm = bodyText.includes("Log training session");
      routeResult.checks.hasRecentTraining = bodyText.includes("Recent training");
    }

    if (route === "/cardio") {
      routeResult.checks.hasCardioForm = bodyText.includes("Log cardio");
      routeResult.checks.hasRecentCardio = bodyText.includes("Recent cardio");
    }

    if (route === "/reports") {
      routeResult.checks.hasChart = (await page.locator("svg").count()) > 0;
      routeResult.checks.hasWeightVsCalories = bodyText.includes("Weight vs calories");
    }

    if (route === "/weekly-check-in") {
      routeResult.checks.hasRunButton = bodyText.includes("Run weekly check-in");
      routeResult.checks.hasLatestReport = bodyText.includes("Latest weekly report");
    }

    if (route === "/settings") {
      routeResult.checks.hasProfileForm = bodyText.includes("Profile and macro targets");
      routeResult.checks.hasAuthStatus = bodyText.includes("Auth status");
    }

    if (route === "/sign-in") {
      routeResult.checks.hasSignInForm = bodyText.includes("Sign in with email");
    }

    await context.close();
    return routeResult;
  } catch (error) {
    await context.close();
    return {
      route,
      status: null,
      heading: null,
      navLabels: [],
      formCount: 0,
      consoleErrors,
      requestFailures,
      error: String(error),
      checks: {}
    };
  }
}

async function runInteractions(browser) {
  const context = await browser.newContext({
    ...devices["iPhone 13"]
  });
  const page = await context.newPage();
  const interactionResults = {};

  try {
    await page.goto(`${baseUrl}/food/add`, { waitUntil: "commit", timeout: 10000 });
    await page.waitForSelector("body", { timeout: 10000 });
    await page.getByPlaceholder("Chicken burrito bowl").fill("QA Chicken Rice");
    await page.getByPlaceholder("1 bowl").fill("1 bowl");
    await page.locator('input[type="number"]').nth(0).fill("550");
    await page.locator('input[type="number"]').nth(1).fill("45");
    await page.locator('input[type="number"]').nth(2).fill("60");
    await page.locator('input[type="number"]').nth(3).fill("12");
    await page.getByRole("button", { name: "Save food entry" }).click();
    await page.waitForTimeout(1000);
    interactionResults.foodAddSaved = (await page.locator("text=Food entry saved.").count()) > 0;
  } catch (error) {
    interactionResults.foodAddSaved = false;
    interactionResults.foodAddError = String(error);
  }

  try {
    await page.goto(`${baseUrl}/weekly-check-in`, { waitUntil: "commit", timeout: 10000 });
    await page.waitForSelector("body", { timeout: 10000 });
    await page.getByRole("button", { name: "Run weekly check-in" }).click();
    await page.waitForTimeout(1500);
    interactionResults.weeklyCheckInRan =
      (await page.locator("text=Weekly analysis refreshed.").count()) > 0;
  } catch (error) {
    interactionResults.weeklyCheckInRan = false;
    interactionResults.weeklyCheckInError = String(error);
  }

  try {
    await page.goto(`${baseUrl}/sign-in`, { waitUntil: "commit", timeout: 10000 });
    await page.waitForSelector("body", { timeout: 10000 });
    await page.getByPlaceholder("you@example.com").fill("demo@example.com");
    await page.getByRole("button", { name: "Send magic link" }).click();
    await page.waitForTimeout(800);
    interactionResults.signInFeedback =
      (await page.locator("text=Supabase env vars are not configured. The app is currently running in demo mode.").count()) >
      0;
  } catch (error) {
    interactionResults.signInFeedback = false;
    interactionResults.signInError = String(error);
  }

  await context.close();
  return interactionResults;
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const routeResults = [];

  for (const route of routes) {
    routeResults.push(await inspectRoute(browser, route));
  }

  const interactionResults = await runInteractions(browser);

  await browser.close();
  console.log(JSON.stringify({ routeResults, interactionResults }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
