# 帳不漏（暫名）— 一筆都不漏的記帳 PWA

純前端 PWA，資料只存在使用者裝置（localStorage），可離線、可安裝到手機主畫面與電腦。

## 防漏記功能
- iPhone 捷徑「交易」自動化（Apple Pay / 錢包刷卡觸發）→ 剪貼簿或 URL 自動進帳
- 通知 / 簡訊 / Email 文字解析（銀行刷卡、LINE Pay、街口、悠遊付、全支付）
- Android Web Share Target：從任何 App「分享」文字到帳不漏
- 財政部電子發票載具 CSV 匯入、紙本發票 QR 掃描，並與刷卡紀錄自動去重合併
- 銀行 / 信用卡對帳單 CSV 匯入（UTF-8 / Big5）
- 收件匣確認流程、可能重複標示、分類自動學習
- 漏記日曆、「今天沒花錢」標記、每日提醒（.ics 行事曆）
- 帳戶餘額對帳找差額、週期帳單 / 訂閱自動入帳、預算

## URL 介面
`?a=add&amount=120&merchant=全家&card=CUBE&src=applepay`、`?a=add&text=<通知全文>`、`?a=quick`、`?a=inbox`

## 開發
無建置步驟，任何靜態伺服器即可：`python3 -m http.server`
