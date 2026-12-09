# 安全教育訓練平台 V2.0 — Phase 2 廠商申請與帳號管理

## 本階段新增
- 外部廠商申請表：公司資料、統編及申請管理員資料；Supabase 寄送邀請信，由申請者自行設定密碼。
- `vendor-apply` Edge Function：伺服器端建立待審廠商、申請者 Auth 帳號及申請紀錄。
- 平台最高管理員審核：核准或駁回廠商申請。
- `admin-review-application` Edge Function：驗證呼叫者必須是有效 `platform_admin`，再執行審核。
- 廠商管理員新增員工：透過 `vendor-invite-employee` 發送 Supabase 邀請信並建立同公司員工資料。
- 前端只使用 Supabase anon/publishable key；service_role 僅存在 Edge Function secrets。

## 重要部署前提
1. 這是 Phase 2 整合測試包，不能視為已部署或已通過正式安全稽核。
2. 先保留現有 `supabase-config.js`，不要覆蓋或上傳它；本包不含該檔。
3. 目前 GitHub Pages 分支是 `v2-phase2-test`，建議先下載/備份該分支現有檔案，再上傳本包前端檔案至該分支根目錄。
4. Edge Functions 必須部署到同一個 Supabase Project；設定 Supabase secrets：`SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY`、`SITE_URL`。service_role key 不可放在 GitHub 或瀏覽器。
5. Supabase Auth → URL Configuration 請設定 Site URL 為 GitHub Pages 網址，並把該網址加入 Redirect URLs。
6. Supabase Auth Email 必須可寄送驗證/邀請信。若未設定 SMTP，申請者可能無法收到郵件。
7. Edge Functions 使用 `verify_jwt = true` 的預設保護。`vendor-apply` 為公開申請入口，部署時需設 `verify_jwt = false`；函數內仍需做輸入驗證與防濫用控管。建議後續加 CAPTCHA、速率限制及申請稽核。
8. `vendor-apply` 會透過 Supabase Auth 邀請信建立使用者；申請者由邀請連結自行設定密碼。請設定可用的 SMTP 與 Auth Redirect URL。
9. 正式上線前需加入交易式 RPC/補償流程、Email 通知範本、稽核、備份、資料保留、個資告知與跨租戶測試。

## 部署步驟

### A. GitHub Pages 前端
將以下檔案更新到 `SAFTY-TEST` 的 `v2-phase2-test` 分支根目錄：
- `index.html`
- `app.js`
- `styles.css`
- `manifest.json`
- `sw.js`
- `.gitignore`

不要上傳 `supabase-config.example.js` 作為正式設定，也不要覆蓋現有 `supabase-config.js`。確認 `.gitignore` 排除 `supabase-config.js`。

### B. Supabase Edge Functions
在本機安裝 Supabase CLI 並登入/連結目前測試 Project，從此資料夾執行：
```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY SITE_URL=https://muratecservice-tech.github.io/SAFTY-TEST/
supabase functions deploy vendor-apply --no-verify-jwt
supabase functions deploy admin-review-application
supabase functions deploy vendor-invite-employee
```
只在 CLI secrets 設定輸入 service_role key；不要貼到聊天或 GitHub。

### C. 測試順序
1. 以無痕視窗開啟網站，提交測試廠商申請（使用可收信的測試 Email）。
2. 確認 Supabase `companies`、`company_applications`、`profiles` 建立一筆 pending 資料。
3. 以平台最高管理員登入，按「核准」。
4. 確認 company status=approved、application status=approved、vendor admin profile status=active。
5. 以廠商管理員登入，新增一位測試員工，確認邀請信送達且 profile company_id 與廠商一致。
6. 建立第二家測試廠商後，驗證 A 廠商管理員不能讀取/新增/修改 B 廠商資料。
7. 確認拒絕審核及重複審核的結果。

## 權限與限制
- 不要為了讓畫面通過而關閉 RLS。
- 不要把 `service_role` 或任何 secret key 放進 `supabase-config.js`、`app.js`、GitHub。
- 本階段未包含課程內容播放、服務端測驗計分、CSV 匯出及 Kintone API。
- 目前資料庫的 `training_attempts` trigger 仍以資料列 score 設定 passed；測驗功能尚未開放，後續需改為伺服器端計分。
- Edge Function 程式碼需要在 Supabase 測試專案部署及端對端驗證後才可視為可用。
