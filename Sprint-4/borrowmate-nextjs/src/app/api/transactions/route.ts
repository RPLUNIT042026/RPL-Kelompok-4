import { NextResponse } from "next/server";
import { validateRequestDates } from "@/lib/domain/validators";
import { requireApiUser } from "@/lib/services/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => ({}));
  const itemId = Number(body.item_id);
  const startDate = String(body.start_date ?? "").trim();
  const endDate = String(body.end_date ?? "").trim();
  const purpose = String(body.purpose ?? "").trim();

  if (!Number.isInteger(itemId) || itemId <= 0) {
    return NextResponse.json({ error: "Barang tidak valid." }, { status: 400 });
  }

  const errors = validateRequestDates({
    start_date: startDate,
    end_date: endDate,
    purpose,
  });

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  const admin = createAdminSupabase();
  const { data, error } = await admin.rpc("create_borrow_request", {
    p_item_id: itemId,
    p_borrower_id: auth.profile.id,
    p_start_date: startDate,
    p_end_date: endDate,
    p_purpose: purpose,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const result = data as { ok: boolean; error?: string; code?: string; transaction_id?: number };
  if (!result.ok) {
    if (result.code === "conflict") {
      return NextResponse.json(
        {
          errors: {
            conflict: result.error,
            start_date: "Jadwal bentrok dengan peminjaman lain.",
          },
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: result.error ?? "Pengajuan gagal." }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    transaction_id: result.transaction_id,
    message: "Pengajuan terkirim. Pemilik akan menanggapi dalam 2 hari.",
  });
}
