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


## v1.2：網路資料整合與原始 Logo 還原

- 還原 KMZ 的 118 個圖示及所有 884 筆原始對應；38 張上傳圖片中，37 張以影像差異比對對回原圖示，較高畫質原圖優先；1 張未能對回的圖存為「待指派 Logo」。合計 119 個圖示。
- Logo 套用順序：不顯示設定、使用者上傳圖片、指定圖片網址、指定 Logo、原始店家 ID、同品牌設定、最長店名別名。未知品牌不任意猜測。
- 編輯店家可選用 Logo 庫、上傳 PNG/JPG/WebP（壓縮成最大 256px WebP）或填網址。上傳圖隨店家 JSON 同步 GitHub，不會因裝置不同消失。
- 「批次補資料」依目前篩選清單，將 20 間店的附近查詢合為一批，逐批請求。以名稱相似度、地理距離與候選差距比對，確定符合者才可一鍵套用；有疑義時顯示候選供選擇。
- 「網路找店」查詢目前地圖範圍，預設找拉麵與沾麵；可指定店名，勾選多間一次新增。請將地圖放大至街區以控制查詢範圍。
- 公開資料來源：OpenStreetMap via Overpass（https://overpass.private.coffee/api/interpreter）。顯示來源連結、查詢時間及原始營業時間字串；僅補空白欄位，個人筆記、收藏與手動資料保留。來源缺資料不代表歇業。
- 查詢結果快取 24 小時（依店家座標與名稱區分）；逾時或來源失敗不會當作「查無店家」，已完成的批次仍可套用。每次 HTTP 請求限制 35 秒，可隨時停止。
- 這是使用者主動發起的公開資料查詢，沒有背景排程，也未接入 Google 評論、即時營業狀態或收費 Places API。
- 若目前裝置有未同步草稿，會保留草稿；Logo 可透過獨立 Logo 庫依 ID 還原。沒有未同步修改時，開啟網站會讀取 GitHub Pages 最新資料。

### 資料授權與限制

公開店家資訊 © OpenStreetMap contributors，依 ODbL 提供：https://www.openstreetmap.org/copyright 。Logo 由使用者提供；保留原始連結來源。公開資料不保證所有店家都有地址、電話或營業時間，請以店家官方公告為準。

### 檢查

執行 `node tests/integration.mjs` 檢查 Logo 還原、品牌沿用、錯分店拒絕、手動欄位與筆記保留及來源 URL。
