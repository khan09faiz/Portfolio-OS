"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function DashboardActions({ portfolioId }: { portfolioId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function duplicate() {
    setLoading("duplicate");
    await fetch(`/api/portfolios/${portfolioId}/duplicate`, { method: "POST" });
    setLoading(null);
    router.refresh();
  }

  async function remove() {
    if (!confirm("Delete this portfolio? This cannot be undone.")) return;
    setLoading("delete");
    await fetch(`/api/portfolios/${portfolioId}`, { method: "DELETE" });
    setLoading(null);
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="ghost" disabled={!!loading} onClick={duplicate}>
        {loading === "duplicate" ? "Duplicating…" : "Duplicate"}
      </Button>
      <Button size="sm" variant="ghost" disabled={!!loading} onClick={remove} className="text-red-600">
        {loading === "delete" ? "Deleting…" : "Delete"}
      </Button>
    </div>
  );
}
