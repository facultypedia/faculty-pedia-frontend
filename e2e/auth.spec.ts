import { test, expect, Page } from "@playwright/test";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const TOKEN_KEY = "faculty-pedia-auth-token";
const ROLE_KEY = "user-role";
const STUDENT_DATA_KEY = "faculty-pedia-student-data";

async function seedStudentSession(page: Page) {
  await page.addInitScript(({ tokenKey, roleKey, dataKey }) => {
    // Seed once per tab, so the app's own logout / 401 handling can clear it
    if (sessionStorage.getItem("e2e-student-seeded")) return;
    sessionStorage.setItem("e2e-student-seeded", "1");
    localStorage.setItem(tokenKey, "fake-student-jwt");
    localStorage.setItem(roleKey, "student");
    localStorage.setItem(
      dataKey,
      JSON.stringify({ _id: "stu123", name: "Alice", email: "alice@test.com" })
    );
  }, { tokenKey: TOKEN_KEY, roleKey: ROLE_KEY, dataKey: STUDENT_DATA_KEY });
}

// ─── Tests ───────────────────────────────────────────────────────────────────

test.describe("Authentication flows", () => {

  // ─── Login page ────────────────────────────────────────────────────────────

  test.describe("login page", () => {
    test("renders email and password inputs", async ({ page }) => {
      await page.goto("/login");
      await expect(page.getByLabel(/email/i).or(page.getByPlaceholder(/email/i))).toBeVisible();
      await expect(page.getByLabel(/password/i).or(page.getByPlaceholder(/password/i))).toBeVisible();
    });

    test("redirects to / when a student session already exists", async ({ page }) => {
      await seedStudentSession(page);
      await page.goto("/login");
      await expect(page).toHaveURL((url) => url.pathname === "/");
    });

    test("returns an already logged-in student to the ?redirect= page", async ({ page }) => {
      await seedStudentSession(page);
      await page.goto(`/login?redirect=${encodeURIComponent("/exams/neet?tab=1")}`);
      await expect(page).toHaveURL(
        (url) => url.pathname === "/exams/neet" && url.search === "?tab=1",
        { timeout: 8000 }
      );
    });

    test("ignores an off-site ?redirect= value", async ({ page, baseURL }) => {
      await seedStudentSession(page);
      await page.goto(`/login?redirect=${encodeURIComponent("//example.com/phish")}`);
      await expect(page).toHaveURL(
        (url) => url.origin === new URL(baseURL!).origin && url.pathname === "/",
        { timeout: 8000 }
      );
    });

    test("shows error message on wrong credentials", async ({ page }) => {
      await page.goto("/login");

      await page
        .getByLabel(/email/i)
        .or(page.getByPlaceholder(/email/i))
        .fill("wrong@example.com");

      await page
        .getByLabel(/password/i)
        .or(page.getByPlaceholder(/password/i))
        .fill("wrongpassword");

      await page.getByRole("button", { name: /login|sign in/i }).click();

      // Should show some error feedback (toast or inline message)
      await expect(
        page.getByText(/invalid|incorrect|wrong|not found|failed/i)
      ).toBeVisible({ timeout: 8000 });
    });
  });

  // ─── Protected route: /exams/* ──────────────────────────────────────────────

  test.describe("protected route /exams/neet", () => {
    test("redirects unauthenticated user to /login with the page as ?redirect=", async ({ page }) => {
      // Ensure no session
      await page.goto("/");
      await page.evaluate(() => {
        localStorage.clear();
      });
      await page.goto("/exams/neet");

      // Should end up on login page, remembering where the user was going
      await expect(page).toHaveURL(
        (url) =>
          url.pathname === "/login" &&
          url.searchParams.get("redirect") === "/exams/neet",
        { timeout: 8000 }
      );
    });

    test("allows authenticated student to view /exams/neet", async ({ page, baseURL }) => {
      await seedStudentSession(page);
      await page
        .context()
        .addCookies([{ name: "fp_session", value: "student", url: baseURL! }]);
      await page.goto("/exams/neet");

      // Should NOT redirect away from /exams/neet
      await expect(page).not.toHaveURL(/\/login/);
      await expect(page).toHaveURL(/\/exams\/neet/);
    });
  });

  // ─── Session expiry (401 → clear + redirect) ───────────────────────────────

  test.describe("session expiry", () => {
    test("clears localStorage and redirects to /login when API returns 401", async ({
      page,
      baseURL,
    }) => {
      await seedStudentSession(page);
      // Plant the session cookie so middleware lets the page load and its API calls run
      await page
        .context()
        .addCookies([{ name: "fp_session", value: "student", url: baseURL! }]);

      // Intercept any API call and return 401
      await page.route("**/api/**", (route) => {
        route.fulfill({ status: 401, body: JSON.stringify({ message: "Unauthorized" }) });
      });

      await page.goto("/exams/neet");

      // The axios interceptor in config.js clears storage + redirects on 401
      await expect(page).toHaveURL(
        (url) => url.pathname === "/login" && url.searchParams.has("message"),
        { timeout: 10000 }
      );

      // Verify localStorage was cleared
      const token = await page.evaluate(
        (key) => localStorage.getItem(key),
        TOKEN_KEY
      );
      expect(token).toBeNull();
    });
  });

  // ─── Student signup redirect ────────────────────────────────────────────────

  test.describe("join-as-student page", () => {
    test("redirects away from signup if already logged in as student", async ({
      page,
    }) => {
      await seedStudentSession(page);
      await page.goto("/join-as-student");
      await expect(page).toHaveURL((url) => url.pathname === "/", { timeout: 5000 });
    });
  });
});
