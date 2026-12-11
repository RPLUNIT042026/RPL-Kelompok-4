import Link from "next/link";

export function AdminTabs({ activeTab }: { activeTab: "dashboard" | "kategori" | "moderasi" }) {
  return (
    <div className="mb-6 flex flex-wrap gap-2">
      <Link
        href="/admin-panel"
        className="pill"
        aria-current={activeTab === "dashboard" ? "true" : undefined}
      >
        Ringkasan
      </Link>
      <Link
        href="/admin-panel/kategori"
        className="pill"
        aria-current={activeTab === "kategori" ? "true" : undefined}
      >
        Kategori
      </Link>
      <Link
        href="/admin-panel/moderasi"
        className="pill"
        aria-current={activeTab === "moderasi" ? "true" : undefined}
      >
        Moderasi
      </Link>
    </div>
  );
}
