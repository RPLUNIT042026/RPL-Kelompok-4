import { AlertTriangle, CheckCircle, Info } from "lucide-react";

interface AlertBannerProps {
  variant?: "success" | "error" | "info";
  message: string;
}

export function AlertBanner({ variant = "info", message }: AlertBannerProps) {
  const cls =
    variant === "success"
      ? "alert-success"
      : variant === "error"
      ? "alert-error"
      : "alert-info";

  return (
    <div className={`alert ${cls}`} role={variant === "error" ? "alert" : "status"}>
      {variant === "success" ? (
        <CheckCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
      ) : variant === "error" ? (
        <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
      ) : (
        <Info className="h-6 w-6 shrink-0" aria-hidden="true" />
      )}
      <p className="font-medium">{message}</p>
    </div>
  );
}
