import Link from "next/link";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}

export function EmptyState({ title, description, actionHref, actionLabel }: EmptyStateProps) {
  return (
    <div className="card p-8 text-center sm:p-10">
      <div className="float-soft mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-dashed border-pine-border bg-mist text-pine">
        <Inbox className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="section-title">{title}</h2>
      <p className="muted mx-auto mt-1.5 max-w-md">{description}</p>
      {actionHref && actionLabel && (
        <div className="mt-5">
          <Link href={actionHref} className="btn btn-primary">
            {actionLabel}
          </Link>
        </div>
      )}
    </div>
  );
}
