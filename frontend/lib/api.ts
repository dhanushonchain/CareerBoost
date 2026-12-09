import { z } from "zod";

const healthSchema = z.object({ status: z.literal("ok") });

export async function fetchHealth(signal?: AbortSignal): Promise<boolean> {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
  const response = await fetch(`${base}/api/v1/health`, { signal, cache: "no-store" });
  if (!response.ok) return false;
  return healthSchema.safeParse(await response.json()).success;
}
