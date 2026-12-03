# EduSuite 4-in-1 (GitHub Pages Edition)

Bộ ứng dụng học tập, thi đánh giá năng lực trực tuyến giám sát AI, họp trực tuyến chuẩn Google Meet và diễn đàn Firebase chạy hoàn toàn bằng tĩnh (Static HTTPS trên GitHub Pages).

## Đưa lên GitHub Pages trong 2 bước

### Cách 1: Đẩy bằng Git CLI (đã `git init` & commit sẵn trong thư mục này)
1. Tạo một Repository công khai (**Public**) mới trên GitHub (ví dụ `edusuite-online`). **Không** tích chọn thêm README/gitignore khi tạo.
2. Mở terminal trong thư mục `edusuite-github-pages` và chạy đúng 2 lệnh sau (thay `<TEN_REPO>`):

```bash
git remote add origin https://github.com/tiendungxautrai88-boop/<TEN_REPO>.git
git push -u origin main
```

### Cách 2: Kéo & thả trực tiếp trên trình duyệt
1. Tạo Repository công khai mới trên GitHub -> chọn **Add file** -> **Upload files**.
2. Kéo toàn bộ tệp trong thư mục `edusuite-github-pages` (nhớ gồm `index.html` và `.nojekyll`) vào rồi bấm **Commit changes**.

### Bật GitHub Pages & Firebase HTTPS
1. Vào **Settings -> Pages** trong repository GitHub:
   - Chọn **Source**: `Deploy from a branch` (`main` / `(root)`) **hoặc** `GitHub Actions` (đã có sẵn `.github/workflows/deploy-pages.yml`).
2. Sau ~1 phút, mở địa chỉ: `https://tiendungxautrai88-boop.github.io/<TEN_REPO>/`
   - Vào thẳng Phòng họp EduMeet: `.../?app=edumeet` (hoặc link mời `.../?app=edumeet&meet=ABC-DEFG-HIJ`)
   - Vào thẳng Phòng thi ĐGNL: `.../?app=eduguard`
   - Vào thẳng Học 2 cột: `.../?app=learning`
   - Vào thẳng Diễn đàn Firebase: `.../?app=forum`
3. Trong **Firebase Console** (`hoctap-343b2`):
   - Vào **Authentication -> Sign-in method**: bật **Anonymous**.
   - Vào **Authentication -> Settings -> Authorized domains**: thêm `tiendungxautrai88-boop.github.io`.
   - Deploy bộ luật bảo mật: `firebase deploy --only firestore:rules`.

> **Lưu ý:** Gói **Next.js + LiveKit SFU** (`edumeet-nextjs`) cần môi trường server (như **Vercel**) để chạy API Route `/api/livekit/token`. Bản `index.html` trên GitHub Pages chạy mượt toàn bộ Camera/Micro, Chia sẻ màn hình, Ghi hình 1080p, AI MediaPipe 650ms, WebRTC PeerJS và Firebase Realtime/Firestore qua HTTPS.
