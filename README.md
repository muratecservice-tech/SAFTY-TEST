# 安全教育訓練平台 V2.0 — Phase 2 前端整合測試包

## 目前包含
- Supabase Auth Email/Password 登入
- 依 `profiles.role` 顯示三種工作區：`platform_admin`、`vendor_admin`、`vendor_employee`
- 依 Phase 1 schema 讀取廠商、申請、會員、訓練紀錄
- 手機優先版介面與 PWA 基本檔案

## 重要：這是整合測試版，不是完整正式上線版
目前前端刻意沒有開放以下會改變資料或安全權限的功能：
- 廠商自助申請及公司建立
- 平台管理員核准廠商／建立廠商管理員
- 廠商管理員邀請員工
- CSV 匯出
- 課程測驗提交與計分
- Kintone API 同步

這些功能需要先完成並測試 Supabase Edge Functions／伺服器端驗證。尤其不可讓瀏覽器自行提交分數來決定合格狀態；目前 Phase 1 SQL 的 trigger 只依傳入 score 設定 passed，正式上線前必須以伺服器端答案驗證及計分取代。

## 設定步驟
1. 將 `supabase-config.example.js` 複製一份並命名為 `supabase-config.js`。
2. 填入 Supabase Project URL 與 anon/public key（可在 Supabase Project Settings → API 取得）。
3. **只使用 anon/public key**。絕不可放入 `service_role`、secret key 或 Kintone API Token。
4. `supabase-config.js` 不應提交到公開 GitHub；請在 GitHub `.gitignore` 加入該檔案，並以安全方式在部署環境設定公開 anon key。
5. 本版使用 Phase 1 的資料表與欄位：`companies`、`profiles`、`company_applications`、`training_attempts`。
6. 以已建立的 `allen_tu@muratec.com.tw` 平台管理員帳號登入，確認 `profiles.role=platform_admin`、`status=active`。

## GitHub 更新方式（先用新分支測試）
1. 保留原 `main` 分支作為 V1.x 回復點。
2. 在 GitHub 建立新分支 `v2-phase2-test`。
3. 上傳本資料夾內的檔案至 Repository 根目錄；先不要刪除舊版 `main`。
4. 確認 `supabase-config.js` 沒有被上傳，且 `.gitignore` 已排除它。
5. GitHub Pages 若要測試此分支，需在 Settings → Pages 選擇該分支；正式主線切換等安全測試通過後再做。

## 測試限制與注意
- 目前管理員／廠商頁面只讀取 RLS 允許的資料；若查詢失敗，應先檢查 Phase 1 SQL 與 RLS，不要關閉 RLS 來繞過。
- `vendor_admin` 必須先由可信任的管理流程設定 `company_id`、`role`、`status`；員工帳號亦須由受控流程加入公司並啟用。
- 由於目前 `company_applications` 與 `companies` 尚無完整安全建立流程，前端不會提供自助申請按鈕。
- 正式對外開放前需完成 Edge Functions、服務端測驗、審核流程、CSV 權限、Kintone 整合、個資告知、備份、日誌與安全測試。

## 檔案
- `index.html`：登入與三種角色工作區
- `app.js`：Supabase Auth 與資料讀取
- `styles.css`：響應式樣式
- `supabase-config.example.js`：設定範本
- `manifest.json`、`sw.js`：PWA 基本檔案
