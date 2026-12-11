import { Star } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Hero } from "@/components/Hero";
import { ProfileForm } from "@/components/ProfileForm";
import { displayName, requirePageUser } from "@/lib/services/auth";
import { getProfileReviews, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function ProfilePage() {
  const user = await requirePageUser();
  const [unreadCount, reviewData] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getProfileReviews(user.id),
  ]);

  const name = displayName(user);
  const initials =
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?";

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="profil"
      hero={<Hero title="Profil Saya" subtitle="Kelola informasi akun dan lihat ulasan yang diterima." />}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProfileForm profile={user} />
        </div>

        <aside className="space-y-4">
          <div className="card p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-pine font-serif text-xl font-bold text-white">
                {initials}
              </div>
              <div>
                <h2 className="section-title">{name}</h2>
                <p className="muted text-sm">NIM: {user.nim || "-"}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-pine/15 pt-4">
              <Star className="h-5 w-5 fill-current text-pine" aria-hidden="true" />
              {reviewData.ratingCount > 0 ? (
                <span className="font-semibold">
                  {reviewData.ratingAvg} / 5 ({reviewData.ratingCount} ulasan)
                </span>
              ) : (
                <span className="muted text-sm">Belum ada ulasan</span>
              )}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="section-title">Ulasan Terbaru</h2>
            {reviewData.reviews.length === 0 ? (
              <p className="muted mt-2 text-sm">Belum ada ulasan yang diterima.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {reviewData.reviews.map((r) => (
                  <li key={r.id} className="border-b border-pine/10 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between text-sm">
                      <strong className="text-pine">
                        {r.reviewer?.full_name || r.reviewer?.username || "Pengguna"}
                      </strong>
                      <span className="font-semibold">{r.rating} / 5</span>
                    </div>
                    <p className="muted mt-1 text-sm">{r.comment || "Tanpa komentar."}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
