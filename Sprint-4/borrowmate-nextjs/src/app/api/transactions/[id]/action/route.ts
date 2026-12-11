import { NextResponse } from "next/server";
import type { TransactionAction } from "@/lib/domain/types";
import { ACTION_MESSAGES } from "@/lib/domain/workflow";
import { requireApiUser } from "@/lib/services/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const txId = Number(id);
  const body = await request.json().catch(() => ({}));
  const action = String(body.action ?? "") as TransactionAction;
  const note = String(body.alasan ?? body.note ?? "").trim();

  if (!(action in ACTION_MESSAGES)) {
    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  }

  const admin = createAdminSupabase();
  const { data, error } = await admin.rpc("apply_transaction_action", {
    p_tx_id: txId,
    p_actor_id: auth.profile.id,
    p_action: action,
    p_note: note,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const result = data as { ok: boolean; error?: string; new_status?: string };
  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? "Aksi gagal." }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    new_status: result.new_status,
    message: ACTION_MESSAGES[action],
  });
}
