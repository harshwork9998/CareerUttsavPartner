import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ADMIN_API_TIMEOUT_MS,
  AdminApiTimeoutError,
  adminApiFetch,
} from "@/lib/admin-api-fetch";

describe("adminApiFetch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("aborts slow requests without retrying", async () => {
    const fetchMock = vi.fn((_input: RequestInfo, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const pending = adminApiFetch("http://admin.example/api/test", { method: "POST" });
  const rejection = expect(pending).rejects.toBeInstanceOf(AdminApiTimeoutError);
  await vi.advanceTimersByTimeAsync(ADMIN_API_TIMEOUT_MS);
  await rejection;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});