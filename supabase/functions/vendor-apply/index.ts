
// Supabase Edge Function: vendor-apply
// Required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  try {
    const b = await req.json();
    const required = [
      "company_name", "tax_id", "address", "company_phone",
      "admin_name", "admin_email", "admin_phone",
    ];

    if (required.some((k) => typeof b[k] !== "string" || !b[k].trim())) {
      return reply({ error: "請完整填寫申請資料" }, 400);
    }

    if (!/^\d{8}$/.test(b.tax_id)) {
      return reply({ error: "統一編號需為 8 位數字" }, 400);
    }

    const email = b.admin_email.trim().toLowerCase();

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: existing } = await admin
      .from("companies")
      .select("id")
      .eq("tax_id", b.tax_id)
      .maybeSingle();

    if (existing) {
      return reply({ error: "此統一編號已提出申請或已建立廠商資料" }, 409);
    }

    const { data: userData, error: userErr } =
      await admin.auth.admin.inviteUserByEmail(email, {
        data: {
          full_name: b.admin_name.trim(),
          phone: b.admin_phone.trim(),
        },
        redirectTo: Deno.env.get("SITE_URL") || undefined,
      });

    if (userErr) throw userErr;

    const uid = userData.user.id;

    try {
      const { data: co, error: coErr } = await admin
        .from("companies")
        .insert({
          legal_name: b.company_name.trim(),
          tax_id: b.tax_id,
          address: b.address.trim(),
          phone: b.company_phone.trim(),
          status: "pending",
        })
        .select("id")
        .single();

      if (coErr) throw coErr;

      const { error: pErr } = await admin.from("profiles").upsert({
        id: uid,
        email,
        full_name: b.admin_name.trim(),
        phone: b.admin_phone.trim(),
        company_id: co.id,
        role: "vendor_admin",
        status: "pending",
      }, { onConflict: "id" });

      if (pErr) throw pErr;

      const { error: aErr } = await admin
        .from("company_applications")
        .insert({
          applicant_user_id: uid,
          company_id: co.id,
          admin_name: b.admin_name.trim(),
          admin_email: email,
          status: "pending",
        });

      if (aErr) throw aErr;

      await admin.from("audit_logs").insert({
        actor_id: uid,
        company_id: co.id,
        action: "vendor_application_submitted",
        target_type: "company_application",
        target_id: co.id,
        details: { admin_email: email },
      });

      return reply({
        ok: true,
        message: "申請已建立。請至 Email 接受邀請並設定密碼，完成後等待平台審核。",
      });
    } catch (err) {
      await admin.from("companies").delete().eq("tax_id", b.tax_id);
      await admin.auth.admin.deleteUser(uid);
      throw err;
    }
  } catch (e) {
    return reply({ error: e.message || "申請處理失敗" }, 400);
  }
});
