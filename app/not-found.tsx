import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid gap-3">
      <h1 className="text-2xl font-extrabold">That page is not in Authly.</h1>
      <Link href="/" className="font-extrabold underline">
        Back to the queue
      </Link>
    </div>
  );
}
