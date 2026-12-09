"use client";

import { useEffect, useState } from "react";
import { fetchHealth } from "@/lib/api";

export function HealthStatus() {
  const [status, setStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then((healthy) => setStatus(healthy ? "online" : "offline"))
      .catch(() => {
        if (!controller.signal.aborted) setStatus("offline");
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="health" role="status" aria-live="polite">
      <span className={`health-dot health-dot--${status}`} />
      {status === "checking" ? "Checking API" : status === "online" ? "API connected" : "API unavailable"}
    </div>
  );
}
