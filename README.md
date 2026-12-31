# Nhiii's Sweet 16 Birthday World 🎀

Website sinh nhật dạng từng màn hình riêng (không cuộn một trang dài), dùng HTML/CSS/JavaScript + Firebase.

## 1. Xem thử website trên máy

Cách dễ nhất:
- Mở thư mục bằng VS Code.
- Cài extension **Live Server**.
- Bấm chuột phải `index.html` → **Open with Live Server**.

Hoặc đưa thư mục lên GitHub và kết nối Netlify. Vì JavaScript dùng `type="module"`, nên không nên mở file bằng cách double-click `index.html`.

## 2. Tạo Firebase (để lưu thư)

1. Vào https://console.firebase.google.com/ và đăng nhập Google.
2. Chọn **Create a project** (tạo dự án), đặt tên ví dụ `nhiii-sweet-16`.
3. Trong Project Overview, bấm biểu tượng Web `</>` để đăng ký ứng dụng web.
4. Đặt tên app `Nhiii Birthday Website`. Không cần bật Firebase Hosting.
5. Firebase hiện đoạn `firebaseConfig`. Copy các giá trị vào `firebase.js`, thay đúng các dòng `PASTE_...`.
6. Mở **Build → Firestore Database → Create database**. Chọn chế độ production. Chọn location gần Việt Nam nếu được gợi ý.
7. Mở **Build → Authentication → Get started → Sign-in method → Email/Password** và bật Email/Password.
8. Trong Authentication → Users → Add user, tạo email và mật khẩu quản trị cho Nhiii. Dùng mật khẩu mạnh và không chia sẻ.
9. Bấm vào user vừa tạo, copy **User UID**.
10. Dán UID vào `ADMIN_UID` trong `firebase.js`.
11. Mở `firestore.rules`, thay `PASTE_ADMIN_UID_HERE` bằng chính UID đó.
12. Trong Firebase → Firestore Database → Rules, dán toàn bộ nội dung `firestore.rules`, rồi bấm **Publish**.

### Bảo mật thư riêng tư — đọc kỹ nha

- Thư `private` chỉ được đọc bởi UID quản trị đã đặt trong Firestore Rules.
- Khách không thể đọc thư riêng tư bằng cách mở DevTools hay tự sửa giao diện.
- Không bao giờ đặt mật khẩu Firebase trong code.
- `firebase.js` có cấu hình web công khai (đây là bình thường); lớp bảo vệ thật sự là Firestore Rules.
- Không chia sẻ email/mật khẩu quản trị.
- Khi cần đổi tài khoản quản trị, cập nhật UID ở cả `firebase.js` và `firestore.rules`.
- Rules hiện cho phép khách gửi thư và chỉ admin sửa/xóa. Nếu sau này muốn thêm chống spam/captcha, có thể bổ sung App Check hoặc một dịch vụ chống spam.

## 3. Đưa lên GitHub và Netlify

1. Tạo repository GitHub mới, ví dụ `nhiii-sweet-16`.
2. Upload các file trong thư mục này: `index.html`, `style.css`, `script.js`, `firebase.js`, `firestore.rules`, `README.md`.
3. Vào https://app.netlify.com/ → Add new site → Import an existing project.
4. Chọn GitHub và repository vừa tạo.
5. Build command để trống; Publish directory điền `.`.
6. Bấm Deploy. Netlify sẽ cấp một đường dẫn website.
7. Trong Firebase Authentication → Settings → Authorized domains, thêm domain Netlify của Nhiii (ví dụ `ten-site.netlify.app`) nếu Firebase yêu cầu.

## 4. Thử nghiệm sau khi cấu hình

- Gửi một thư công khai: thư cần xuất hiện ở trang Love Notes.
- Gửi một thư riêng tư: thư không xuất hiện ở bảng công khai.
- Vào NHIII'S ADMIN, đăng nhập đúng email/mật khẩu quản trị: thư riêng tư mới hiện.
- Đăng xuất rồi thử lại: thư riêng tư phải biến mất và không thể đọc từ tài khoản khách.

## 5. Chỉnh sửa nội dung và ảnh

- Chỉnh chữ: sửa trong `index.html`.
- Chỉnh màu, font, kích thước: sửa trong `style.css`.
- Chỉnh hiệu ứng, câu hỏi quiz, cách chuyển trang: sửa trong `script.js`.
- Ảnh của Nhiii: thay khung `.photo-placeholder` trong `index.html` bằng:
  `<img class="birthday-photo" src="images/ten-anh.jpg" alt="Ảnh Nhiii">`
  rồi thêm CSS cho `.birthday-photo` nếu muốn.
- Có thể tạo thư mục `images` trong GitHub để chứa ảnh.

## 6. Ghi chú

- Website dùng nhạc nền tự tạo bằng Web Audio API, chỉ phát sau khi khách bấm nút.
- Ngày sinh nhật hiển thị: 01/01/2027.
- Quiz có 15 câu; câu 4 chấp nhận cả A và B nhưng tối đa vẫn 1 điểm.
- Chưa cấu hình Firebase thì giao diện vẫn chạy, nhưng gửi thư và tải thư sẽ hiện thông báo hướng dẫn thay vì giả vờ lưu dữ liệu.
