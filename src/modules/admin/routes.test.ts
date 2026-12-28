import { expect, test } from "bun:test";
import { createApp } from "../../server/app";

test.each(["/api/admin/domains", "/api/admin/catalogue/import-aiml"])(
  "%s requires a session",
  async (path) => {
    const response = await createApp().request(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      error: { code: "UNAUTHENTICATED" },
    });
  },
);
