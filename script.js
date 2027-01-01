import { auth, db, ADMIN_UID } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  collection,
  doc,
  writeBatch,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = (selector) => document.querySelector(selector);
const screens = ["intro", "about", "cake", "quiz", "letter", "notes", "end"];

let currentScreen = "intro";
let currentQuestion = 0;
let score = 0;
let selectedAnswer = null;
let musicOn = false;
let audioContext = null;
let melodyTimer = null;
let currentUser = null;
let authReady = false;
let loadingLetters = false;

function friendlyError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/email-already-in-use": "Email này đã được đăng ký rồi.",
    "auth/invalid-email": "Email không hợp lệ.",
    "auth/weak-password": "Mật khẩu cần có ít nhất 6 ký tự.",
    "auth/invalid-credential": "Email hoặc mật khẩu chưa chính xác.",
    "auth/user-not-found": "Không tìm thấy tài khoản này.",
    "auth/wrong-password": "Email hoặc mật khẩu chưa chính xác.",
    "auth/too-many-requests": "Bạn thử lại sau một chút nhé.",
    "permission-denied": "Bạn chưa có quyền thực hiện thao tác này. Hãy kiểm tra Firestore Rules.",
    "unavailable": "Không thể kết nối Firebase. Hãy thử lại nhé."
  };
  return messages[code] || error?.message || "Đã xảy ra lỗi. Vui lòng thử lại.";
}

/* =========================
   SCREEN NAVIGATION
========================= */

function goTo(name) {
  const target = $("#screen-" + name);
  if (!target) return;

  document.querySelectorAll(".screen").forEach(screen => screen.classList.remove("active"));
  target.classList.add("active");
  currentScreen = name;

  const index = screens.indexOf(name);
  const isBirthdayScreen = index !== -1;

  $("#pageCount").textContent = isBirthdayScreen
    ? `${String(index + 1).padStart(2, "0")} / 07`
    : "ADMIN";

  $("#prevBtn").disabled = !isBirthdayScreen || index <= 0;
  $("#nextBtn").disabled = !isBirthdayScreen || index >= screens.length - 1;

  $("#topbar").classList.toggle("visible", name !== "intro");
  $("#navigation").classList.toggle("visible", isBirthdayScreen && name !== "intro");
  $("#adminShortcut").hidden = name === "admin";

  if (name === "quiz" && currentQuestion === 0) renderQuestion();
  if (name === "letter" && authReady && currentUser) loadPublicLetters();
  if (name === "admin" && currentUser?.uid === ADMIN_UID) loadAdminLetters();
}

function nextScreen() {
  const index = screens.indexOf(currentScreen);
  if (index >= 0 && index < screens.length - 1) goTo(screens[index + 1]);
}

function prevScreen() {
  const index = screens.indexOf(currentScreen);
  if (index > 0) goTo(screens[index - 1]);
}

$("#nextBtn").addEventListener("click", nextScreen);
$("#prevBtn").addEventListener("click", prevScreen);
document.querySelectorAll("[data-next]").forEach(button => button.addEventListener("click", nextScreen));
document.querySelectorAll("[data-prev]").forEach(button => button.addEventListener("click", prevScreen));

/* =========================
   GIFT + SPARKLES
========================= */

function createSparkles(amount = 25) {
  const symbols = ["✨", "💗", "🌸", "⭐", "🎀"];
  for (let i = 0; i < amount; i++) {
    const sparkle = document.createElement("span");
    sparkle.className = "sparkle";
    sparkle.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    sparkle.style.left = Math.random() * 100 + "vw";
    sparkle.style.top = (45 + Math.random() * 40) + "vh";
    sparkle.style.fontSize = (12 + Math.random() * 20) + "px";
    document.body.appendChild(sparkle);
    setTimeout(() => sparkle.remove(), 1600);
  }
}

function openGift() {
  if ($("#openGift").disabled) return;
  $("#gift").classList.add("opened");
  createSparkles(35);
  $("#openGift").disabled = true;
  setTimeout(() => {
    goTo("about");
    $("#openGift").disabled = false;
  }, 650);
}

$("#openGift").addEventListener("click", openGift);
$("#gift").addEventListener("click", openGift);

/* =========================
   CAKE
========================= */

$("#blowCandles").addEventListener("click", () => {
  $(".cake-wrap").classList.add("blown");
  $("#wishMessage").textContent = "Điều ước đã được gửi đến vũ trụ rồi! 💗";
  createSparkles(20);
});

/* =========================
   QUIZ
========================= */

const questions = [
  { question: "Câu 1. Màu sắc yêu thích là gì?", answers: ["A. Hồng", "B. Xanh", "C. Tím", "D. Trắng"], correct: 0 },
  { question: "Câu 2. Bạn thích điều gì nhất?", answers: ["A. Ngủ", "B. Đi chơi", "C. Nghe nhạc", "D. Tất cả"], correct: 3 },
  { question: "Câu 3. Một ngày hoàn hảo sẽ như thế nào?", answers: ["A. Ở nhà", "B. Đi chơi", "C. Ăn ngon", "D. Tuỳ tâm trạng"], correct: 3 },
  { question: "Câu 4. Bạn thích những điều nào?", answers: ["A. Quà tặng", "B. Lời chúc", "C. Cả A và B", "D. Không cần gì"], correct: 2 },
  { question: "Câu 5. Bạn thích mùa nào?", answers: ["A. Xuân", "B. Hạ", "C. Thu", "D. Đông"], correct: 2 },
  { question: "Câu 6. Bạn thích món quà nào?", answers: ["A. Gấu bông", "B. Hoa", "C. Đồ handmade", "D. Bất ngờ nào cũng thích"], correct: 3 },
  { question: "Câu 7. Bạn thích đi đâu?", answers: ["A. Biển", "B. Núi", "C. Thành phố", "D. Ở nhà"], correct: 0 },
  { question: "Câu 8. Bạn thích kiểu nhạc nào?", answers: ["A. Pop", "B. Ballad", "C. R&B", "D. Tất cả"], correct: 3 },
  { question: "Câu 9. Tuổi mới bạn mong điều gì nhất?", answers: ["A. Nhiều tiền", "B. Hạnh phúc", "C. Nhiều quà", "D. Đi du lịch"], correct: 1 },
  { question: "Câu 10. Bạn thích buổi nào trong ngày?", answers: ["A. Sáng", "B. Trưa", "C. Chiều", "D. Tối"], correct: 3 },
  { question: "Câu 11. Bạn thích đồ uống nào?", answers: ["A. Trà sữa", "B. Nước ép", "C. Soda", "D. Cà phê"], correct: 0 },
  { question: "Câu 12. Bạn thích phong cách nào?", answers: ["A. Kawaii", "B. Công chúa", "C. Năng động", "D. Tuỳ hôm"], correct: 1 },
  { question: "Câu 13. Bạn thích con vật nào?", answers: ["A. Mèo", "B. Chó", "C. Thỏ", "D. Tất cả"], correct: 0 },
  { question: "Câu 14. Điều gì khiến bạn vui?", answers: ["A. Được quan tâm", "B. Được tặng quà", "C. Gặp bạn bè", "D. Tất cả"], correct: 3 },
  { question: "Câu 15. Lời chúc dành cho tuổi 16 là gì?", answers: ["A. Luôn vui vẻ", "B. Luôn may mắn", "C. Luôn được yêu thương", "D. Tất cả"], correct: 3 }
];

function renderQuestion() {
  const item = questions[currentQuestion];
  if (!item) return;

  selectedAnswer = null;
  $("#quizNumber").textContent = `Question ${currentQuestion + 1} / ${questions.length}`;
  $("#quizProgress").style.width = `${(currentQuestion / questions.length) * 100}%`;
  $("#questionText").textContent = item.question;
  $("#quizFeedback").textContent = "";
  $("#nextQuestion").disabled = true;
  $("#nextQuestion").style.display = "inline-block";
  $("#nextQuestion").textContent = currentQuestion === questions.length - 1 ? "See my result ♡" : "Next question →";
  $("#quizResult").textContent = "";
  $("#answerList").innerHTML = "";

  item.answers.forEach((answer, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-option";
    button.textContent = answer;
    button.addEventListener("click", () => {
      if (selectedAnswer !== null) return;
      selectedAnswer = index;
      document.querySelectorAll(".answer-option").forEach(option => { option.disabled = true; });
      button.classList.add("selected");
      if (index === item.correct) {
        score++;
        $("#quizFeedback").textContent = "Chính xác! Giỏi quá ♡";
      } else {
        $("#quizFeedback").textContent = "Đã ghi nhận đáp án của bạn!";
      }
      $("#nextQuestion").disabled = false;
    });
    $("#answerList").appendChild(button);
  });
}

$("#nextQuestion").addEventListener("click", () => {
  if (selectedAnswer === null) return;
  currentQuestion++;
  if (currentQuestion >= questions.length) {
    $("#questionText").textContent = "Quiz completed! 🎀";
    $("#answerList").innerHTML = "";
    $("#quizNumber").textContent = "Your result";
    $("#quizProgress").style.width = "100%";
    $("#quizFeedback").textContent = "";
    $("#nextQuestion").style.display = "none";
    $("#quizResult").textContent = `Bạn đã trả lời đúng ${score}/${questions.length} câu. Cảm ơn bạn đã chơi nhé! 💗`;
    return;
  }
  renderQuestion();
});

/* =========================
   AUTHENTICATION
========================= */

$("#visitorLoginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("#visitorLoginEmail").value.trim();
  const password = $("#visitorLoginPassword").value;
  const button = event.submitter;
  button.disabled = true;
  $("#visitorAuthStatus").textContent = "Đang đăng nhập...";
  try {
    await signInWithEmailAndPassword(auth, email, password);
    $("#visitorAuthStatus").textContent = "Đăng nhập thành công! ♡";
    $("#visitorLoginForm").reset();
  } catch (error) {
    $("#visitorAuthStatus").textContent = friendlyError(error);
  } finally {
    button.disabled = false;
  }
});

$("#visitorRegisterForm").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("#visitorRegisterEmail").value.trim();
  const password = $("#visitorRegisterPassword").value;
  const button = event.submitter;
  button.disabled = true;
  $("#visitorAuthStatus").textContent = "Đang tạo tài khoản...";
  try {
    await createUserWithEmailAndPassword(auth, email, password);
    $("#visitorAuthStatus").textContent = "Tạo tài khoản thành công! ♡";
    $("#visitorRegisterForm").reset();
  } catch (error) {
    $("#visitorAuthStatus").textContent = friendlyError(error);
  } finally {
    button.disabled = false;
  }
});

async function logoutCurrentUser() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    alert(friendlyError(error));
  }
}

$("#visitorLogoutBtn").addEventListener("click", logoutCurrentUser);
$("#logoutBtn").addEventListener("click", logoutCurrentUser);

$("#adminLoginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("#adminEmail").value.trim();
  const password = $("#adminPassword").value;
  const button = event.submitter;
  button.disabled = true;
  $("#adminLoginStatus").textContent = "Đang xác thực tài khoản...";
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    if (credential.user.uid !== ADMIN_UID) {
      await signOut(auth);
      $("#adminLoginStatus").textContent = "Tài khoản này không có quyền Admin.";
      return;
    }
    $("#adminLoginStatus").textContent = "Đăng nhập Admin thành công!";
  } catch (error) {
    $("#adminLoginStatus").textContent = friendlyError(error);
  } finally {
    button.disabled = false;
  }
});

onAuthStateChanged(auth, async user => {
  currentUser = user;
  authReady = true;

  const isAdmin = Boolean(user && user.uid === ADMIN_UID);
  $("#visitorAuth").hidden = Boolean(user);
  $("#visitorLoggedIn").hidden = !user;
  $("#letterForm").hidden = !user;
  $("#visitorEmail").textContent = user
    ? `${user.email || "Tài khoản"}${isAdmin ? " · Admin" : ""}`
    : "";

  if (user) {
    $("#visitorAuthStatus").textContent = "";
    if (currentScreen === "letter") await loadPublicLetters();
  } else {
    $("#publicLetters").innerHTML = "<p>Đăng nhập để xem danh sách thư nhé!</p>";
  }

  if (currentScreen === "admin") {
    $("#adminLoginForm").hidden = isAdmin;
    $("#adminPanel").hidden = !isAdmin;
    if (isAdmin) await loadAdminLetters();
  } else {
    $("#adminLoginForm").hidden = false;
    $("#adminPanel").hidden = true;
  }
});

/* =========================
   LETTERS: METADATA + CONTENT
   letters/{id} = uid, nickname, sticker, visibility, createdAt
   letterContents/{id} = uid, message
========================= */

function formatDate(timestamp) {
  if (!timestamp?.toDate) return "Vừa xong";
  return timestamp.toDate().toLocaleString("vi-VN", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

function makeLetterCard(metadata, message, adminMode = false, letterId = "") {
  const card = document.createElement("article");
  card.className = "letter-card";

  const heading = document.createElement("div");
  heading.className = "letter-card-heading";

  const sender = document.createElement("strong");
  sender.textContent = `${metadata.sticker || "💗"} ${metadata.nickname || "Ẩn danh"}`;

  const privacy = document.createElement("span");
  privacy.className = "privacy-label";
  privacy.textContent = metadata.visibility === "private" ? "🔒 Riêng tư" : "🌷 Công khai";

  heading.append(sender, privacy);

  const date = document.createElement("small");
  date.className = "letter-date";
  date.textContent = formatDate(metadata.createdAt);

  const body = document.createElement("p");
  body.className = "letter-message";
  body.textContent = message === null
    ? "🔒 Nội dung thư riêng tư — chỉ Admin mới có thể đọc."
    : message;

  card.append(heading, date, body);

  if (adminMode) {
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "secondary-btn delete-letter-btn";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", async () => {
      if (!confirm("Bạn có chắc muốn xoá thư này không?")) return;
      deleteButton.disabled = true;
      try {
        // Chỉ Admin được phép xóa cả hai tài liệu.
        const batch = writeBatch(db);
        batch.delete(doc(db, "letterContents", letterId));
        batch.delete(doc(db, "letters", letterId));
        await batch.commit();
        await loadAdminLetters();
        if (currentScreen === "letter") await loadPublicLetters();
      } catch (error) {
        console.error(error);
        alert("Không thể xoá thư: " + friendlyError(error));
        deleteButton.disabled = false;
      }
    });
    card.appendChild(deleteButton);
  }

  return card;
}

async function getLetterRows(adminMode = false) {
  const lettersQuery = query(collection(db, "letters"), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(lettersQuery);

  const rows = await Promise.all(snapshot.docs.map(async item => {
    const metadata = item.data();
    let message = null;

    if (adminMode || metadata.visibility === "public") {
      try {
        const { getDoc } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
        const contentDoc = await getDoc(doc(db, "letterContents", item.id));
        message = contentDoc.exists() ? (contentDoc.data().message || "") : "";
      } catch (error) {
        console.error("Không đọc được nội dung thư", item.id, error);
        message = "[Không thể tải nội dung thư]";
      }
    }

    return { id: item.id, metadata, message };
  }));

  return rows;
}

async function loadPublicLetters() {
  if (!currentUser || loadingLetters) return;
  loadingLetters = true;
  const container = $("#publicLetters");
  container.innerHTML = "<p>Đang tải danh sách thư...</p>";

  try {
    const rows = await getLetterRows(false);
    container.innerHTML = "";
    if (!rows.length) {
      container.textContent = "Chưa có lời chúc nào. Hãy là người đầu tiên gửi thư nhé! 💗";
      return;
    }
    rows.forEach(row => container.appendChild(makeLetterCard(row.metadata, row.message)));
  } catch (error) {
    console.error(error);
    container.textContent = "Không tải được danh sách thư: " + friendlyError(error);
  } finally {
    loadingLetters = false;
  }
}

async function loadAdminLetters() {
  if (!currentUser || currentUser.uid !== ADMIN_UID) return;
  const container = $("#adminLetters");
  container.innerHTML = "<p>Đang tải thư...</p>";

  try {
    const rows = await getLetterRows(true);
    container.innerHTML = "";
    if (!rows.length) {
      container.textContent = "Chưa có lời chúc nào.";
      return;
    }
    rows.forEach(row => container.appendChild(
      makeLetterCard(row.metadata, row.message, true, row.id)
    ));
    $("#adminStatus").textContent = `Tổng số thư: ${rows.length}`;
  } catch (error) {
    console.error(error);
    container.textContent = "Không tải được thư: " + friendlyError(error);
  }
}

$("#letterForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!auth.currentUser) {
    $("#letterStatus").textContent = "Bạn cần đăng nhập để gửi thư nhé!";
    return;
  }

  const nickname = $("#nickname").value.trim();
  const message = $("#message").value.trim();
  const sticker = $("#sticker").value;
  const visibility = $("#privateLetter").checked ? "private" : "public";

  if (!nickname || !message) {
    $("#letterStatus").textContent = "Bạn hãy điền đầy đủ thông tin nhé!";
    return;
  }

  const submitButton = $("#letterForm button[type='submit']");
  submitButton.disabled = true;
  $("#letterStatus").textContent = "Đang gửi lời chúc...";

  try {
    const letterRef = doc(collection(db, "letters"));
    const contentRef = doc(db, "letterContents", letterRef.id);
    const batch = writeBatch(db);

    batch.set(letterRef, {
      uid: auth.currentUser.uid,
      nickname,
      sticker,
      visibility,
      createdAt: serverTimestamp()
    });

    batch.set(contentRef, {
      uid: auth.currentUser.uid,
      message
    });

    await batch.commit();
    $("#letterStatus").textContent = "Đã gửi lời chúc thành công! Cảm ơn bạn ♡";
    $("#letterForm").reset();
    await loadPublicLetters();
  } catch (error) {
    console.error(error);
    $("#letterStatus").textContent = "Gửi chưa thành công: " + friendlyError(error);
  } finally {
    submitButton.disabled = false;
  }
});

/* =========================
   ADMIN NAVIGATION
========================= */

$("#adminShortcut").addEventListener("click", () => {
  goTo("admin");
  if (currentUser?.uid === ADMIN_UID) {
    $("#adminLoginForm").hidden = true;
    $("#adminPanel").hidden = false;
    loadAdminLetters();
  } else {
    $("#adminLoginForm").hidden = false;
    $("#adminPanel").hidden = true;
  }
});

$("#backFromAdmin").addEventListener("click", () => goTo("intro"));

/* =========================
   BACKGROUND MUSIC
========================= */

function playNote(frequency, duration = 0.22) {
  if (!audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.07, audioContext.currentTime + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function startMusic() {
  const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46,
    659.25, 783.99, 987.77, 783.99, 698.46, 659.25, 587.33, 523.25];
  let index = 0;
  clearInterval(melodyTimer);
  melodyTimer = setInterval(() => {
    if (!musicOn) return;
    playNote(melody[index], 0.25);
    index = (index + 1) % melody.length;
  }, 300);
}

async function toggleMusic() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext = new AudioContextClass();
  }
  if (audioContext.state === "suspended") await audioContext.resume();
  musicOn = !musicOn;
  if (musicOn) {
    startMusic();
    $("#musicToggle").textContent = "♫ Music: ON";
  } else {
    clearInterval(melodyTimer);
    $("#musicToggle").textContent = "♫ Music: OFF";
  }
}
$("#musicToggle").addEventListener("click", toggleMusic);

/* =========================
   RESTART + START
========================= */

$("#restartBtn").addEventListener("click", () => {
  currentQuestion = 0;
  score = 0;
  selectedAnswer = null;
  $("#quizResult").textContent = "";
  $("#nextQuestion").style.display = "inline-block";
  $(".cake-wrap").classList.remove("blown");
  $("#wishMessage").textContent = "";
  $("#gift").classList.remove("opened");
  goTo("intro");
});

goTo("intro");
