export const ADMIN_API_TIMEOUT_MS = 30_000;

export class AdminApiTimeoutError extends Error {
  constructor(message = "Admin request timed out") {
    super(message);
    this.name = "AdminApiTimeoutError";
  }
}

export async function adminApiFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const timeoutMs = ADMIN_API_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new AdminApiTimeoutError();
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}