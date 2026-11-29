/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { PrivateDemo } from "@/components/assistant/workspace";
import { buildContext } from "@/lib/ai/context";
import { renderAnswer } from "@/lib/ai/grounding";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("shows cancel, ignores a delayed result after cancel, then renders quota fallback and evidence", async () => {
  const fallback = renderAnswer(buildContext("pollutant", { now: 0, demo: true }), "quota");
  let signal: AbortSignal | null | undefined;
  let finish!: (response: Response) => void;
  const fetch = vi.fn()
    .mockImplementationOnce((_, options: RequestInit) => {
      signal = options.signal;
      return new Promise<Response>((resolve) => { finish = resolve; });
    })
    .mockResolvedValueOnce(Response.json(fallback));
  vi.stubGlobal("fetch", fetch);
  const user = userEvent.setup();
  render(<PrivateDemo />);
  const token = screen.getByLabelText("Private demo token");
  await user.type(token, "a".repeat(64));
  await user.click(screen.getByRole("button", { name: "Generate synthetic explanation" }));
  expect(await screen.findByText("Waiting for a structured Gemini response…")).toBeDefined();
  await user.click(screen.getByRole("button", { name: "Cancel generation" }));
  expect(signal?.aborted).toBe(true);
  finish(Response.json(fallback));
  expect(screen.queryByText(/Gemini quota/)).toBeNull();
  await user.type(token, "a".repeat(64));
  await user.click(screen.getByRole("button", { name: "Generate synthetic explanation" }));
  expect(await screen.findByText(/Gemini quota was unavailable/)).toBeDefined();
  expect(screen.getByText("AirWise rule-based explanation")).toBeDefined();
  await user.click(screen.getByText("Evidence and sources"));
  expect(screen.getByRole("link", { name: /Particulate matter basics/ })).toBeDefined();
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ mode: "demo", topic: "pollutant" });
});

it("aborts an outstanding request when the account-scoped workspace unmounts", async () => {
  let signal: AbortSignal | null | undefined;
  vi.stubGlobal("fetch", vi.fn((_, options: RequestInit) => {
    signal = options.signal;
    return new Promise(() => {});
  }));
  const user = userEvent.setup();
  const { unmount } = render(<PrivateDemo />);
  await user.type(screen.getByLabelText("Private demo token"), "a".repeat(64));
  await user.click(screen.getByRole("button", { name: "Generate synthetic explanation" }));
  unmount();
  expect(signal?.aborted).toBe(true);
});
