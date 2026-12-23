import { render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Home from "@/app/page";
import { setupFakeSupabase } from "./helpers/fakeSupabase";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("トップページに見出しが表示される", async () => {
  setupFakeSupabase();

  render(<Home />);

  expect(
    screen.getByRole("heading", { level: 1, name: "タスク管理カンバン" }),
  ).toBeDefined();
  await screen.findByRole("region", { name: "Todo" });
});
