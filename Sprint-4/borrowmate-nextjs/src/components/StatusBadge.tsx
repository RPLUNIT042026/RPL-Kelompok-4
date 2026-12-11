import {
  AlertTriangle,
  Ban,
  CheckCheck,
  CheckCircle,
  Clock,
  Hourglass,
  Info,
  Package,
  XCircle,
} from "lucide-react";
import { STATUS_BADGES } from "@/lib/domain/constants";
import type { TransactionStatus } from "@/lib/domain/types";

function BadgeIcon({ name }: { name: string }) {
  const cls = "h-4 w-4 shrink-0";
  switch (name) {
    case "clock":
      return <Clock className={cls} aria-hidden="true" />;
    case "check-circle":
      return <CheckCircle className={cls} aria-hidden="true" />;
    case "package":
      return <Package className={cls} aria-hidden="true" />;
    case "hourglass":
      return <Hourglass className={cls} aria-hidden="true" />;
    case "check-check":
      return <CheckCheck className={cls} aria-hidden="true" />;
    case "x-circle":
      return <XCircle className={cls} aria-hidden="true" />;
    case "ban":
      return <Ban className={cls} aria-hidden="true" />;
    default:
      return <Info className={cls} aria-hidden="true" />;
  }
}

export function StatusBadge({ status }: { status: TransactionStatus }) {
  const info = STATUS_BADGES[status] ?? {
    label: status,
    icon: "info",
    css: "bg-white border-pine",
  };
  return (
    <span className={`badge ${info.css}`}>
      <BadgeIcon name={info.icon} />
      <span className="sr-only">Status: </span>
      {info.label}
    </span>
  );
}

export function LateFlag() {
  return (
    <span className="badge border-solid border-pine bg-white">
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
      Terlambat
    </span>
  );
}
