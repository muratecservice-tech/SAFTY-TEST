# 安全教育訓練平台 V1.0 免費測試原型

## 功能
- 手機優先 PWA 介面，支援 iPhone、Android、桌面瀏覽器
- 測試登入：任意 Email＋密碼（尚未驗證身分）
- 內建「職場安全衛生基礎」示範課程，5 頁內容
- 每頁可使用瀏覽器 SpeechSynthesis 以繁體中文朗讀
- 5 題測驗、80 分及格、可重考
- 本機保存進度、成績、合格日及合格日加兩年的示範回訓日期
- 示範主管管理頁、CSV 匯出

## 重要限制
本版尚未連接 Supabase：登入只是測試入口；資料存在目前瀏覽器 localStorage，不會跨裝置同步；主管頁只能看同一瀏覽器資料；沒有真正 Email 通知或自動排程。語音由裝置瀏覽器即時合成，各裝置聲音可能不同。課程與題目是示範內容，正式安全訓練前必須由公司職安專責人員審核並補充公司程序、法規依據及作業風險。

## GitHub Pages 部署
1. 將 ZIP 解壓縮，把 index.html、styles.css、app.js、manifest.json、sw.js 放在 repository 根目錄。
2. GitHub Repository → Settings → Pages → Deploy from a branch → main / root。
3. 等待部署完成後，用 iPhone Safari 或 Android Chrome 開啟網址。
4. iPhone：分享 → 加入主畫面；Android：Chrome 選單 → 安裝應用程式。

## 下一階段 Supabase
建立 profiles、courses、lessons、questions、enrollments、attempts、training_records 等資料表，啟用 Auth 並設定 Row Level Security。管理員權限必須由資料庫端驗證，不能只靠前端隱藏介面。
