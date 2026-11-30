# 拉麵手帖 — GitHub Pages 版

884 筆原始店家，六種分類，支援地圖、店家編輯、收藏、筆記、KMZ/KML/JSON 匯入及 JSON 匯出。

## 發布
將此專案檔案上傳到儲存庫根目錄，於 Settings → Pages 選擇 Deploy from a branch、main、/ (root)。

## 店家更新
1. 編輯會先儲存到目前裝置及瀏覽器的 IndexedDB 工作副本，清除網站資料會移除副本，請定期匯出。
2. 點「GitHub 同步設定」，填入儲存庫、分支與 fine-grained personal access token。只授權此儲存庫，Contents: Read and write。
3. Token 僅在本次分頁記憶體中，不寫入 localStorage、IndexedDB、原始碼或資料檔。請不要把 Token 貼入聊天或提交到 Git。
4. 點「同步至 GitHub」，會更新 data/stores.json 並建立 commit。
5. 其他裝置在設定中選「取得 GitHub 最新資料」。此操作會取代工作副本，若有未同步修改請先匯出備份。
6. 同步使用檔案 SHA 防止覆寫其他裝置更新；有衝突時保留工作副本並提示先備份。

公開儲存庫的筆記、收藏、造訪記錄也會公開，請勿記錄敏感個資。
此版本不依賴 ChatGPT Sites 或 Cloudflare Worker。GitHub Pages 不提供帳號登入或私人資料庫。

## 資料來源
data/stores.json 由使用者提供的「拉麵、沾麵.kmz」轉換。包含原始照片連結，來源圖片失效時顯示麵碗插圖。
若在舊版網站另有修改，請從舊版匯出備份；本套件初始資料是原始 884 筆店家，不包含未提供的舊站後續修改。
