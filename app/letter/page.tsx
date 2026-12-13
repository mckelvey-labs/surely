import { Suspense } from "react";
import { LetterScreen } from "@/components/letter-screen";

export default function Page() {
  return (
    <Suspense fallback={<p className="font-bold">Opening the letter…</p>}>
      <LetterScreen />
    </Suspense>
  );
}
