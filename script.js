import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  doc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";


const $ = (selector) => document.querySelector(selector);

const screens = [
  "intro",
  "about",
  "cake",
  "quiz",
  "letter",
  "notes",
  "end"
];

let currentScreen = "intro";
let currentQuestion = 0;
let score = 0;
let selectedAnswer = null;
let musicOn = false;
let audioContext = null;
let melodyTimer = null;


/* =========================
   SCREEN NAVIGATION
========================= */

function goTo(name) {
  const target = $("#screen-" + name);

  if (!target) {
    console.error("Không tìm thấy màn hình:", name);
    return;
  }

  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.remove("active");
  });

  target.classList.add("active");
  currentScreen = name;

  const index = screens.indexOf(name);

  $("#pageCount").textContent =
    `${String(index + 1).padStart(2, "0")} / 07`;

  $("#prevBtn").disabled = index <= 0;
  $("#nextBtn").disabled = index >= screens.length - 1;

  $("#topbar").classList.toggle("visible", name !== "intro");
  $("#navigation").classList.toggle("visible", name !== "intro");

  if (name === "quiz" && currentQuestion === 0) {
    renderQuestion();
  }
}

function nextScreen() {
  const index = screens.indexOf(currentScreen);

  if (index < screens.length - 1) {
    goTo(screens[index + 1]);
  }
}

function prevScreen() {
  const index = screens.indexOf(currentScreen);

  if (index > 0) {
    goTo(screens[index - 1]);
  }
}

$("#nextBtn").addEventListener("click", nextScreen);
$("#prevBtn").addEventListener("click", prevScreen);

document.querySelectorAll("[data-next]").forEach(button => {
  button.addEventListener("click", nextScreen);
});

document.querySelectorAll("[data-prev]").forEach(button => {
  button.addEventListener("click", prevScreen);
});


/* =========================
   GIFT + CONFETTI
========================= */

function createSparkles(amount = 25) {
  const symbols = ["✨", "💗", "🌸", "⭐", "🎀"];

  for (let i = 0; i < amount; i++) {
    const sparkle = document.createElement("span");

    sparkle.className = "sparkle";
    sparkle.textContent =
      symbols[Math.floor(Math.random() * symbols.length)];

    sparkle.style.left = Math.random() * 100 + "vw";
    sparkle.style.top = (45 + Math.random() * 40) + "vh";
    sparkle.style.fontSize = (12 + Math.random() * 20) + "px";

    document.body.appendChild(sparkle);

    setTimeout(() => sparkle.remove(), 1600);
  }
}

function openGift() {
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
   BIRTHDAY CAKE
========================= */

$("#blowCandles").addEventListener("click", () => {
  $(".cake-wrap").classList.add("blown");

  $("#wishMessage").textContent =
    "Điều ước đã được gửi đến vũ trụ rồi! 💗";

  createSparkles(20);
});


/* =========================
   QUIZ
========================= */

const questions = [
  {
    question: "Câu 1. Màu sắc yêu thích là gì?",
    answers: ["A. Hồng", "B. Xanh", "C. Tím", "D. Trắng"],
    correct: 0
  },
  {
    question: "Câu 2. Bạn thích điều gì nhất?",
    answers: ["A. Ngủ", "B. Đi chơi", "C. Nghe nhạc", "D. Tất cả"],
    correct: 3
  },
  {
    question: "Câu 3. Một ngày hoàn hảo sẽ như thế nào?",
    answers: ["A. Ở nhà", "B. Đi chơi", "C. Ăn ngon", "D. Tuỳ tâm trạng"],
    correct: 3
  },
  {
    question: "Câu 4. Bạn thích những điều nào?",
    answers: ["A. Quà tặng", "B. Lời chúc", "C. Cả A và B", "D. Không cần gì"],
    correct: 2
  },
  {
    question: "Câu 5. Bạn thích mùa nào?",
    answers: ["A. Xuân", "B. Hạ", "C. Thu", "D. Đông"],
    correct: 2
  },
  {
    question: "Câu 6. Bạn thích món quà nào?",
    answers: ["A. Gấu bông", "B. Hoa", "C. Đồ handmade", "D. Bất ngờ nào cũng thích"],
    correct: 3
  },
  {
    question: "Câu 7. Bạn thích đi đâu?",
    answers: ["A. Biển", "B. Núi", "C. Thành phố", "D. Ở nhà"],
    correct: 0
  },
  {
    question: "Câu 8. Bạn thích kiểu nhạc nào?",
    answers: ["A. Pop", "B. Ballad", "C. R&B", "D. Tất cả"],
    correct: 3
  },
  {
    question: "Câu 9. Tuổi mới bạn mong điều gì nhất?",
    answers: ["A. Nhiều tiền", "B. Hạnh phúc", "C. Nhiều quà", "D. Đi du lịch"],
    correct: 1
  },
  {
    question: "Câu 10. Bạn thích buổi nào trong ngày?",
    answers: ["A. Sáng", "B. Trưa", "C. Chiều", "D. Tối"],
    correct: 3
  },
  {
    question: "Câu 11. Bạn thích đồ uống nào?",
    answers: ["A. Trà sữa", "B. Nước ép", "C. Soda", "D. Cà phê"],
    correct: 0
  },
  {
    question: "Câu 12. Bạn thích phong cách nào?",
    answers: ["A. Kawaii", "B. Công chúa", "C. Năng động", "D. Tuỳ hôm"],
    correct: 1
  },
  {
    question: "Câu 13. Bạn thích con vật nào?",
    answers: ["A. Mèo", "B. Chó", "C. Thỏ", "D. Tất cả"],
    correct: 0
  },
  {
    question: "Câu 14. Điều gì khiến bạn vui?",
    answers: ["A. Được quan tâm", "B. Được tặng quà", "C. Gặp bạn bè", "D. Tất cả"],
    correct: 3
  },
  {
    question: "Câu 15. Lời chúc dành cho tuổi 16 là gì?",
    answers: ["A. Luôn vui vẻ", "B. Luôn may mắn", "C. Luôn được yêu thương", "D. Tất cả"],
    correct: 3
  }
];

function renderQuestion() {
  const item = questions[currentQuestion];

  if (!item) return;

  selectedAnswer = null;

  $("#quizNumber").textContent =
    `Question ${currentQuestion + 1} / ${questions.length}`;

  $("#quizProgress").style.width =
    `${(currentQuestion / questions.length) * 100}%`;

  $("#questionText").textContent = item.question;
  $("#quizFeedback").textContent = "";
  $("#nextQuestion").disabled = true;
  $("#nextQuestion").textContent =
    currentQuestion === questions.length - 1
      ? "See my result ♡"
      : "Next question →";

  $("#answerList").innerHTML = "";

  item.answers.forEach((answer, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "answer-option";
    button.textContent = answer;

    button.addEventListener("click", () => {
      if (selectedAnswer !== null) return;

      selectedAnswer = index;

      document.querySelectorAll(".answer-option").forEach(option => {
        option.disabled = true;
      });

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

    $("#quizResult").textContent =
      `Bạn đã trả lời đúng ${score}/${questions.length} câu. Cảm ơn bạn đã chơi nhé! 💗`;

    return;
  }

  renderQuestion();
});


/* =========================
   FIRESTORE LETTERS
========================= */

$("#letterForm").addEventListener("submit", async event => {
  event.preventDefault();

  const nickname = $("#nickname").value.trim();
  const message = $("#message").value.trim();
  const sticker = $("#sticker").value;
  const isPrivate = $("#privateLetter").checked;

  if (!nickname || !message) {
    $("#letterStatus").textContent = "Bạn hãy điền đầy đủ thông tin nhé!";
    return;
  }

  const submitButton = $("#letterForm button[type='submit']");
  submitButton.disabled = true;
  $("#letterStatus").textContent = "Đang gửi lời chúc...";

  try {
    await addDoc(collection(db, "letters"), {
      nickname,
      message,
      sticker,
      visibility: isPrivate ? "private" : "public",
      createdAt: serverTimestamp()
    });

    $("#letterStatus").textContent =
      "Đã gửi lời chúc thành công! Cảm ơn bạn ♡";

    $("#letterForm").reset();

  } catch (error) {
    console.error(error);

    $("#letterStatus").textContent =
      "Gửi chưa thành công. Hãy kiểm tra kết nối hoặc Firestore Rules nhé.";
  } finally {
    submitButton.disabled = false;
  }
});


/* =========================
   ADMIN LOGIN
========================= */

$("#adminShortcut").addEventListener("click", () => {
  goTo("admin");
});

$("#backFromAdmin").addEventListener("click", () => {
  goTo("intro");
});

$("#adminLoginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const email = $("#adminEmail").value.trim();
  const password = $("#adminPassword").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    $("#adminStatus").textContent = "Đăng nhập thành công!";
  } catch (error) {
    console.error(error);
    $("#adminStatus").textContent =
      "Đăng nhập thất bại. Kiểm tra email và mật khẩu nhé.";
  }
});

onAuthStateChanged(auth, async user => {
  if (user) {
    $("#adminLoginForm").hidden = true;
    $("#adminPanel").hidden = false;
    await loadAdminLetters();
  } else {
    $("#adminLoginForm").hidden = false;
    $("#adminPanel").hidden = true;
  }
});

async function loadAdminLetters() {
  $("#adminLetters").innerHTML = "<p>Đang tải thư...</p>";

  try {
    const lettersQuery = query(
      collection(db, "letters"),
      orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(lettersQuery);

    $("#adminLetters").innerHTML = "";

    if (snapshot.empty) {
      $("#adminLetters").textContent = "Chưa có lời chúc nào.";
      return;
    }

    snapshot.forEach(item => {
      const data = item.data();

      const card = document.createElement("div");
      card.className = "admin-letter";

      const name = document.createElement("strong");
      name.textContent = `${data.sticker || "💗"} ${data.nickname || "Ẩn danh"}`;

      const message = document.createElement("p");
      message.textContent = data.message || "";

      const visibility = document.createElement("small");
      visibility.textContent =
        data.visibility === "private" ? "🔒 Thư riêng tư" : "🌷 Thư công khai";

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "secondary-btn";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", async () => {
        const confirmed = confirm("Bạn có chắc muốn xoá thư này không?");
        if (!confirmed) return;

        try {
          await deleteDoc(doc(db, "letters", item.id));
          await loadAdminLetters();
        } catch (error) {
          alert("Không thể xoá thư. Hãy kiểm tra quyền admin.");
        }
      });

      card.append(name, message, visibility, deleteButton);
      $("#adminLetters").appendChild(card);
    });

  } catch (error) {
    console.error(error);
    $("#adminLetters").textContent =
      "Không tải được thư. Kiểm tra Firestore Rules và Index.";
  }
}

$("#logoutBtn").addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
  }
});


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
  gain.gain.exponentialRampToValueAtTime(
    0.07,
    audioContext.currentTime + 0.03
  );
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    audioContext.currentTime + duration
  );

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function startMusic() {
  const melody = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 880, 698.46,
    659.25, 783.99, 987.77, 783.99,
    698.46, 659.25, 587.33, 523.25
  ];

  let index = 0;

  melodyTimer = setInterval(() => {
    if (!musicOn) return;

    playNote(melody[index], 0.25);
    index = (index + 1) % melody.length;
  }, 300);
}

async function toggleMusic() {
  if (!audioContext) {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    audioContext = new AudioContextClass();
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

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
   RESTART
========================= */

$("#restartBtn").addEventListener("click", () => {
  currentQuestion = 0;
  score = 0;
  selectedAnswer = null;

  $("#quizResult").textContent = "";
  $("#nextQuestion").style.display = "inline-block";

  $(".cake-wrap").classList.remove("blown");
  $("#wishMessage").textContent = "";

  goTo("intro");
});


/* =========================
   START
========================= */

goTo("intro");
