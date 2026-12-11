import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface HeroProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
}

export function Hero({ title, subtitle, backHref, backLabel, actions }: HeroProps) {
  return (
    <section className="hero on-dark">
      <div className="hero-inner flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          {backHref && (
            <Link href={backHref} className="back-link">
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              <span>{backLabel ?? "Kembali"}</span>
            </Link>
          )}
          <h1 className="hero-title">{title}</h1>
          {subtitle && <p className="hero-sub">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </section>
  );
}
