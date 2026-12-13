"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RequestForm } from "@/components/request-form";
import { useStore } from "@/components/store";
import { useTitle } from "@/components/use-now";
import { blankRequest } from "@/lib/blank";

export function NewScreen() {
  useTitle("New request");
  const router = useRouter();
  const { upsertRequest } = useStore();
  const [initial] = useState(() => blankRequest());

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">New request</h1>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Use initials or an internal ID. The checklist for the request type is attached when you save.
        </p>
      </div>
      <RequestForm
        initial={initial}
        mode="create"
        onSubmit={(request) => {
          upsertRequest(request);
          router.push(`/request?id=${encodeURIComponent(request.id)}`);
        }}
      />
    </div>
  );
}
