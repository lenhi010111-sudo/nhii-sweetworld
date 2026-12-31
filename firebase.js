// Nhiii: dán Firebase Web App config vào đây sau khi tạo project.
// Không dán mật khẩu vào file này. Firebase config không phải mật khẩu,
// nhưng quyền đọc/ghi vẫn phải được bảo vệ bằng Firestore Security Rules.
export const firebaseConfig = {
  apiKey: "PASTE_FIREBASE_API_KEY_HERE",
  authDomain: "PASTE_PROJECT_ID_HERE.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID_HERE",
  storageBucket: "PASTE_PROJECT_ID_HERE.firebasestorage.app",
  messagingSenderId: "PASTE_MESSAGING_SENDER_ID_HERE",
  appId: "PASTE_FIREBASE_APP_ID_HERE"
};

// Sau khi tạo tài khoản quản trị trong Firebase Authentication,
// lấy UID của tài khoản đó rồi dán vào đây VÀ trong firestore.rules.
export const ADMIN_UID = "PASTE_ADMIN_UID_HERE";
