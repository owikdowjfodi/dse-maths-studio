# DSE Maths Studio｜HKDSE 必修數學

Form5 paper 學校卷的私人學習網站，包含 121 份 PDF、1,215 題逐題索引及概念筆記。

## 線上使用

[開啟現有私人網站](https://dse-maths-studio.steepmule2.chatgpt.site/)

## 由 GitHub 下載並本機使用

在倉庫按 **Code → Download ZIP**，解壓縮後在資料夾執行：

```sh
python3 build.py
python3 validate.py
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

開啟 [http://127.0.0.1:8765/](http://127.0.0.1:8765/) 。`build.py` 將靜態網頁和 `assets-*.zip` 內的教材及 KaTeX 組合到 `dist/` 。也可直接開啟 `dist/index.html`。

## 檔案

- `index.html`、`app.js`、`style.css`、`lessons.js` 和 `data.js` 是可直接編輯的網頁及題庫資料。
- `assets-*.zip` 包含完整試卷、題圖、課堂筆記原圖及 KaTeX。
- `import-report.json` 記錄 PDF、題號及答案配對覆蓋率。掃描和難度初評仍有待核對的地方。
- `sources.json`、`ocr_scan.py` 及 `import_sources.py` 用於重新匯入。需要 PyMuPDF、Pillow，掃描原稿另需 Tesseract。重新匯入後的資料檔在 `dist/data.js`。

完整網站需要受限存取。GitHub 內的這個版本供私人管理及備份。
