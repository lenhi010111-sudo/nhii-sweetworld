// Nhiii: dán Firebase Web App config vào đây sau khi tạo project.
// Không dán mật khẩu vào file này. Firebase config không phải mật khẩu,
// nhưng quyền đọc/ghi vẫn phải được bảo vệ bằng Firestore Security Rules.

export const firebaseConfig = {
  apiKey: "AIzaSyAQoDJnmdtO6Gf_bKALy5_rw3vvoha_ANE",
  authDomain: "nhii-sweetworld-bbbc3.firebaseapp.com",
  projectId: "nhii-sweetworld-bbbc3",
  storageBucket: "nhii-sweetworld-bbbc3.firebasestorage.app",
  messagingSenderId: "366507325317",
  appId: "1:366507325317:web:24b293353da5d0c1f436ec",
  measurementId: "G-YWS53TCF5W"
};


// Sau khi tạo tài khoản quản trị trong Firebase Authentication,
// lấy UID của tài khoản đó rồi dán vào đây VÀ trong firestore.rules.
export const ADMIN_UID = "n6TLcpF4r0aHejM6ZBwG2u7ZTkB2";
