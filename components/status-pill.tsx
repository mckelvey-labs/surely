import { STATUS_LABEL } from "@/lib/labels";
import type { Status } from "@/lib/types";

const STATUS_CLASS: Record<Status, string> = {
  draft: "bg-secondary text-foreground",
  submitted: "bg-[#d7f6f3] text-[#085f5a]",
  pending_info: "bg-[#fff1cc] text-[#6a4b00]",
  approved: "bg-[#d9f7e6] text-[#0b5b32]",
  denied: "bg-[#fde2e6] text-[#8d1d32]",
  appeal: "bg-[#e4e9ff] text-[#24306b]",
  peer_to_peer: "bg-[#efe4ff] text-[#5b2d86]",
};

export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-extrabold ${STATUS_CLASS[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ToneBanner({ tone, children }: { tone: "overdue" | "soon" | "ok" | "none"; children: React.ReactNode }) {
  const styles = {
    overdue: "bg-[#fde2e6] text-[#6f1220]",
    soon: "bg-[#fff4d6] text-[#6a4b00]",
    ok: "bg-[#e7f7f4] text-[#0b3b45]",
    none: "bg-secondary text-foreground",
  }[tone];
  return <p className={`rounded-2xl px-3 py-2 text-sm font-bold leading-5 ${styles}`}>{children}</p>;
}
