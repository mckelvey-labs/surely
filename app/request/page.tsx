import { Suspense } from "react";
import { RequestScreen } from "@/components/request-screen";

export default function Page() {
  return (
    <Suspense fallback={<p className="font-bold">Opening the request…</p>}>
      <RequestScreen />
    </Suspense>
  );
}
