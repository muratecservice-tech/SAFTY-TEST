
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return reply({ error: "只允許 POST 請求" }, 405);
  }

  try {
    // 取得登入者的 JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return reply({ error: "請先登入管理員帳號" }, 401);
    }

    const token = authHeader.substring(7);

    // 使用 Supabase Secret Key 建立後端管理連線
    const secretKeys = JSON.parse(
      Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"
    );

    const secretKey = secretKeys["default"];
    const supabaseUrl = Deno.env.get("SUPABASE_URL");

    if (!supabaseUrl || !secretKey) {
      return reply({ error: "伺服器環境設定不完整" }, 500);
    }

    const admin = createClient(supabaseUrl, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // 驗證登入者身分
    const { data: authData, error: authError } =
      await admin.auth.getUser(token);

    if (authError || !authData.user) {
      return reply({ error: "登入驗證失敗，請重新登入" }, 401);
    }

    const reviewerId = authData.user.id;

    // 確認是否為啟用中的平台最高管理員
    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id, role, status")
      .eq("id", reviewerId)
      .single();

    if (
      profileError ||
      !profile ||
      profile.role !== "platform_admin" ||
      profile.status !== "active"
    ) {
      return reply({ error: "只有平台最高管理員可以審核廠商申請" }, 403);
    }

    // 取得審核資料
    const body = await req.json();

    const applicationId = body.application_id;
    const decision = body.decision;
    const reviewNote = body.review_note ?? null;

    if (
      typeof applicationId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(applicationId)
    ) {
      return reply({ error: "申請單 ID 格式錯誤" }, 400);
    }

    if (!["approved", "rejected"].includes(decision)) {
      return reply({ error: "審核結果只能是 approved 或 rejected" }, 400);
    }

    if (decision === "rejected" &&
        (typeof reviewNote !== "string" || !reviewNote.trim())) {
      return reply({ error: "拒絕申請時必須填寫原因" }, 400);
    }

    if (
      reviewNote !== null &&
      (typeof reviewNote !== "string" || reviewNote.length > 1000)
    ) {
      return reply({ error: "審核備註格式錯誤或超過 1000 字" }, 400);
    }

    // 呼叫資料庫審核程序
    const { data, error } = await admin.rpc(
      "review_company_application",
      {
        p_application_id: applicationId,
        p_decision: decision,
        p_review_note: reviewNote,
        p_reviewer_id: reviewerId,
      }
    );

    if (error) {
      console.error("Review RPC error:", error);
      return reply({ error: "審核處理失敗：" + error.message }, 400);
    }

    return reply({
      success: true,
      message: decision === "approved"
        ? "廠商申請已核准"
        : "廠商申請已拒絕",
      result: data,
    });

  } catch (error) {
    console.error("Admin review error:", error);
    return reply({
      error: error instanceof Error ? error.message : "伺服器處理失敗",
    }, 500);
  }
});
