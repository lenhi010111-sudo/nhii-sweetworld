import { auth, db, ADMIN_UID } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  collection,
  doc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = selector => document.querySelector(selector);

const screens = [
  "intro", "about", "cake", "quiz",
  "letter", "notes", "end"
];

let currentScreen = "intro";
let currentUser = null;
let qIndex = 0;
let score = 0;
let answered = false;
let audioCtx = null;
let musicTimer = null;
let musicOn = false;
let noteIndex = 0;
let toastTimer = null;

/* =================================
   TOAST
================================= */

function showToast(message) {
  const toast = $("#toast");

  toast.textContent = message;
  toast.hidden = false;

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3500);
}

/* =================================
   EFFECTS
================================= */

function confetti() {
  const bits = ["💗", "🎀", "✨", "🌸", "🧁", "♡", "🦢"];

  for (let i = 0; i < 30; i++) {
    const el = document.createElement("span");

    el.textContent = bits[
      Math.floor(Math.random() * bits.length)
    ];

    Object.assign(el.style, {
      position: "fixed",
      left: Math.random() * 100 + "vw",
      top: (55 + Math.random() * 35) + "vh",
      zIndex: 40,
      pointerEvents: "none",
      fontSize: "1.35rem",
      transition: "transform 1.7s ease, opacity 1.7s"
    });

    document.body.append(el);

    requestAnimationFrame(() => {
      el.style.transform =
        `translateY(-${120 + Math.random() * 130}px) rotate(${Math.random() * 100 - 50}deg)`;

      el.style.opacity = "0";
    });

    setTimeout(() => el.remove(), 1800);
  }
}

/* =================================
   SCREEN NAVIGATION
================================= */

function goTo(name) {
  const target = $("#screen-" + name);

  if (!target) return;

  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.remove("active");
  });

  target.classList.add("active");
  currentScreen = name;

  const isIntro = name === "intro";
  const isAdmin = name === "admin";

  $("#topbar").hidden = isIntro || isAdmin;

  if (!isIntro && !isAdmin) {
    const index = screens.indexOf(name);

    $("#pageIndicator").textContent =
      `${String(index + 1).padStart(2, "0")} / 07`;
  }

  window.scrollTo({
    top: 0,
    behavior: "instant"
  });

  if (name === "notes") {
    loadPublicLetters();
  }

  if (name === "admin" && currentUser?.uid === ADMIN_UID) {
    loadAdminLetters();
  }
}

function nextScreen() {
  const index = screens.indexOf(currentScreen);

  if (index >= 0 && index < screens.length - 1) {
    goTo(screens[index + 1]);
  }
}

function prevScreen() {
  const index = screens.indexOf(currentScreen);

  if (index > 0) {
    goTo(screens[index - 1]);
  }
}

document.querySelectorAll("[data-next]").forEach(button => {
  button.addEventListener("click", nextScreen);
});

document.querySelectorAll("[data-prev]").forEach(button => {
  button.addEventListener("click", prevScreen);
});

/* =================================
   GIFT
================================= */

function openGift() {
  $("#gift").classList.add("gift-opening");
  $("#openGift").disabled = true;

  confetti();

  setTimeout(() => {
    goTo("about");
    $("#openGift").disabled = false;
  }, 650);
}

$("#openGift").addEventListener("click", openGift);
$("#gift").addEventListener("click", openGift);

/* =================================
   CAKE
================================= */

$("#blow").addEventListener("click", () => {
  $("#flames").hidden = true;
  $("#wishResult").hidden = false;
  $("#blow").disabled = true;
  $("#blow").textContent = "WISH SENT ♡";

  confetti();
});

/* =================================
   QUIZ
================================= */

const quiz = [
  ["Màu sắc yêu thích của Nhiii là gì?",
    ["Màu xanh dương", "Màu hồng", "Màu đỏ", "Màu trắng"], [1]],

  ["Món ăn yêu thích của Nhiii là gì?",
    ["Matcha", "Chocomint", "Dâu tây", "Chocolate"], [1]],

  ["Sở thích của Nhiii là gì?",
    ["Vẽ tranh", "Chụp ảnh", "Làm bánh", "Chơi game"], [2]],

  ['Ai là "vợ" Nhiii?',
    ["Jeong Woojin", "You", "Một con mèo", "Bí mật quốc gia"], [0, 1]],

  ["Năm nay Nhiii bước sang tuổi bao nhiêu?",
    ["14", "15", "16", "17"], [2]],

  ["Website sinh nhật của Nhiii mang phong cách nào?",
    ["Cool ngầu màu đen", "Hồng pastel công chúa", "Vintage nâu be", "Tối giản trắng đen"], [1]],

  ["Nhiii thuộc team nào?",
    ["Chỉ thích mèo 🐱", "Chỉ thích chó 🐶", "Thích cả hai", "Không thích thú cưng"], [2]],

  ["Điều gì dễ khiến Nhiii vui nhất?",
    ["Được tặng quà", "Được khen đáng yêu", "Được ăn món mình thích", "Được mọi người quan tâm"], [3]],

  ["Biệt danh đặc biệt được chọn để xuất hiện trên website là gì?",
    ["🎀", "🎂", "🧸", "👑"], [1]],

  ["Muốn trở thành fan cứng của Nhiii thì mọi người cần làm gì?",
    ["Chúc mừng sinh nhật Nhiii", "Gửi lời nhắn đáng yêu", "Quan tâm đến Nhiii", "Tất cả những điều trên"], [3]],

  ["Nhiii thường có kiểu tính cách nào?",
    ["Hướng ngoại", "Hướng nội", "Lúc hướng nội lúc hướng ngoại", "Một con người khó đoán"], [1]],

  ["Nếu có một ngày rảnh hoàn toàn, Nhiii sẽ chọn gì?",
    ["Làm bánh cả ngày", "Xem phim và ăn vặt", "Đi chơi với bạn", "Nằm chill ở nhà"], [2]],

  ["Nhiii thích kiểu quà sinh nhật nào?",
    ["Thư viết tay", "Thú bông", "Đồ handmade", "Bất ngờ gì cũng thích"], [3]],

  ["Một điều mọi người nghĩ Nhiii không thể thiếu mỗi ngày là gì?",
    ["Điện thoại", "Âm nhạc", "Đồ ăn ngon", "Giấc ngủ"], [2]],

  ["Nếu được đi du lịch, mọi người nghĩ Nhiii muốn đi đâu?",
    ["Hàn Quốc", "Nhật Bản", "Trung Quốc", "Đi đâu cũng được miễn vui"], [3]]
];

function renderQuestion() {
  const q = quiz[qIndex];

  answered = false;

  $("#qCount").textContent =
    `Câu ${qIndex + 1} / ${quiz.length}`;

  $("#quizBar").style.width =
    `${(qIndex / quiz.length) * 100}%`;

  $("#questionText").textContent = q[0];
  $("#answers").innerHTML = "";
  $("#feedback").textContent = "";
  $("#nextQuestion").hidden = true;
  $("#scoreResult").hidden = true;

  q[1].forEach((answer, i) => {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = `${"ABCD"[i]}. ${answer}`;

    button.addEventListener("click", () => {
      if (answered) return;

      answered = true;

      const correct = q[2].includes(i);

      if (correct) score++;

      $("#feedback").textContent = correct
        ? "YAYYY, chính xác rồiii!! 💗"
        : "Hihi, tiếc xíu nhaaa 😼";

      [...$("#answers").children].forEach((el, j) => {
        if (q[2].includes(j)) {
          el.classList.add("correct");
        } else if (j === i) {
          el.classList.add("wrong");
        }

        el.disabled = true;
      });

      $("#nextQuestion").hidden = false;
    });

    $("#answers").append(button);
  });
}

function finishQuiz() {
  $("#questionText").textContent = "";
  $("#answers").innerHTML = "";
  $("#nextQuestion").hidden = true;
  $("#quizBar").style.width = "100%";
  $("#qCount").textContent = "FINISHED ♡";

  let message;

  if (score <= 3) {
    message = "Hmmm, có vẻ mọi người cần tìm hiểu Nhiii thêm ồiii =)))";
  } else if (score <= 6) {
    message = "Cũng biết kha khá về tuii đấy nháaa 😼";
  } else if (score <= 9) {
    message = "Ủa alo, sao hiểu tui dữ vậyyy 🙀";
  } else if (score <= 14) {
    message = "CHÍNH THỨC LÀ FAN CỨNG CỦA NHIII! 👑";
  } else {
    message = "Bộ thíc tui hay gì mò hỉu tui hơn cả tui nữa daa 😽";
  }

  $("#scoreResult").hidden = false;

  const heading = document.createElement("h2");
  heading.textContent = `Bạn được ${score}/15 điểm 💗`;

  const paragraph = document.createElement("p");
  paragraph.textContent = message;

  const replay = document.createElement("button");
  replay.type = "button";
  replay.className = "soft";
  replay.textContent = "CHƠI LẠI ♡";

  replay.addEventListener("click", () => {
    qIndex = 0;
    score = 0;
    renderQuestion();
  });

  $("#scoreResult").replaceChildren(
    heading,
    paragraph,
    replay
  );
}

$("#nextQuestion").addEventListener("click", () => {
  if (!answered) return;

  qIndex++;

  if (qIndex < quiz.length) {
    renderQuestion();
  } else {
    finishQuiz();
  }
});

renderQuestion();

/* =================================
   VISITOR AUTH UI
================================= */

function createVisitorAuthUI() {
  if ($("#visitorAuth")) return;

  const form = $("#letterForm");

  const panel = document.createElement("section");
  panel.id = "visitorAuth";
  panel.className = "visitor-auth";

  const heading = document.createElement("div");
  heading.className = "center";

  heading.innerHTML = `
    <p class="eyebrow">♡ YOUR LITTLE ACCOUNT ♡</p>
    <h3>Đăng nhập để gửi thư 💌</h3>
    <p id="visitorAuthMessage">
      Hãy đăng nhập hoặc tạo tài khoản để gửi lời chúc đến Nhiii nhaaa.
    </p>
  `;

  const fields = document.createElement("div");
  fields.id = "visitorAuthFields";

  fields.innerHTML = `
    <label for="visitorEmail">Email</label>
    <input id="visitorEmail" type="email"
      autocomplete="email"
      placeholder="Nhập email của bạn...">

    <label for="visitorPassword">Mật khẩu</label>
    <input id="visitorPassword" type="password"
      autocomplete="current-password"
      minlength="6"
      placeholder="Ít nhất 6 ký tự...">

    <button class="primary full" id="visitorLogin" type="button">
      LOG IN ♡
    </button>

    <button class="soft full" id="visitorRegister" type="button">
      CREATE ACCOUNT 🎀
    </button>
  `;

  const loggedIn = document.createElement("div");
  loggedIn.id = "visitorLoggedIn";
  loggedIn.hidden = true;

  loggedIn.innerHTML = `
    <p id="visitorAccountName"></p>
    <button class="soft full" id="visitorLogout" type="button">
      LOG OUT
    </button>
  `;

  const status = document.createElement("p");
  status.id = "visitorAuthStatus";
  status.className = "feedback";
  status.setAttribute("aria-live", "polite");

  panel.append(heading, fields, loggedIn, status);

  form.parentElement.insertBefore(panel, form);

  $("#visitorLogin").addEventListener("click", visitorLogin);
  $("#visitorRegister").addEventListener("click", visitorRegister);

  $("#visitorLogout").addEventListener("click", async () => {
    try {
      await signOut(auth);
      showToast("Đã đăng xuất tài khoản 💗");
    } catch (error) {
      console.error(error);
      showToast("Chưa thể đăng xuất. Thử lại nha.");
    }
  });
}

function updateVisitorUI() {
  const isLoggedIn = Boolean(currentUser);
  const isAdmin = currentUser?.uid === ADMIN_UID;

  $("#visitorAuthFields").hidden = isLoggedIn;
  $("#visitorLoggedIn").hidden = !isLoggedIn;

  $("#visitorAuthMessage").textContent = isAdmin
    ? "Bạn đang đăng nhập bằng tài khoản quản trị."
    : isLoggedIn
      ? "Bạn đã đăng nhập. Có thể gửi thư cho Nhiii rồi đó 💗"
      : "Hãy đăng nhập hoặc tạo tài khoản để gửi lời chúc nhaaa.";

  if (isLoggedIn) {
    $("#visitorAccountName").textContent = isAdmin
      ? "🔐 ADMIN ACCOUNT"
      : "💗 Đã đăng nhập: " + currentUser.email;
  }

  $("#letterForm").hidden = !isLoggedIn;

  $("#adminLogin").hidden = isAdmin;
  $("#adminLogout").hidden = !isAdmin;

  if (isAdmin) {
    $("#adminStatus").textContent = "Admin đã đăng nhập thành công! 🔐";
  }
}

async function visitorLogin() {
  const email = $("#visitorEmail").value.trim();
  const password = $("#visitorPassword").value;

  if (!email || !password) {
    $("#visitorAuthStatus").textContent =
      "Nhập email và mật khẩu nha 💗";
    return;
  }

  const button = $("#visitorLogin");
  button.disabled = true;

  try {
    await signInWithEmailAndPassword(auth, email, password);

    $("#visitorAuthStatus").textContent =
      "Đăng nhập thành công! 🎀";

    showToast("Chào mừng bạn quay trở lại 💗");

  } catch (error) {
    console.error(error);

    $("#visitorAuthStatus").textContent =
      "Đăng nhập thất bại: " + error.code;

  } finally {
    button.disabled = false;
  }
}

async function visitorRegister() {
  const email = $("#visitorEmail").value.trim();
  const password = $("#visitorPassword").value;

  if (!email || !password) {
    $("#visitorAuthStatus").textContent =
      "Nhập email và mật khẩu nha 💗";
    return;
  }

  if (password.length < 6) {
    $("#visitorAuthStatus").textContent =
      "Mật khẩu cần có ít nhất 6 ký tự nha.";
    return;
  }

  const button = $("#visitorRegister");
  button.disabled = true;

  try {
    await createUserWithEmailAndPassword(auth, email, password);

    $("#visitorAuthStatus").textContent =
      "Tạo tài khoản thành công! Chúc bạn vui vẻ 💗";

    showToast("Tài khoản đã được tạo 🎀");

  } catch (error) {
    console.error(error);

    $("#visitorAuthStatus").textContent =
      error.code === "auth/email-already-in-use"
        ? "Email này đã có tài khoản. Hãy đăng nhập nhé."
        : "Chưa tạo được tài khoản: " + error.code;

  } finally {
    button.disabled = false;
  }
}

/* =================================
   LETTER CARD
================================= */

function makeLetterCard(data, message, options = {}) {
  const card = document.createElement("article");
  card.className = "letter-card";

  const isPrivate = data.visibility === "private";
  const isAdmin = options.admin === true;

  const tease = document.createElement("div");
  tease.className = "letter-tease";

  const sticker = document.createElement("div");
  sticker.className = "letter-sticker";
  sticker.textContent = data.sticker || "💗";

  const name = document.createElement("b");
  name.textContent = data.nickname || "Ẩn danh";

  const hint = document.createElement("p");
  hint.className = "tiny";

  if (isPrivate && !isAdmin) {
    hint.textContent = "🔒 Thư riêng tư — chỉ Nhiii đọc được";
  } else {
    hint.textContent = "Bấm để mở thiệp 💌";
  }

  tease.append(sticker, name, hint);
  card.append(tease);

  if (isPrivate && !isAdmin) {
    return card;
  }

  const body = document.createElement("div");
  body.className = "letter-message";

  const title = document.createElement("b");
  title.textContent = `${data.nickname || "Ẩn danh"} ${data.sticker || "💗"}`;

  const text = document.createElement("p");
  text.textContent = message || "";

  const sign = document.createElement("span");
  sign.className = "tiny";
  sign.textContent = "A little love note for Nhiii ♡";

  body.append(title, text, sign);
  card.append(body);

  card.addEventListener("click", () => {
    card.classList.toggle("open");
  });

  if (isAdmin) {
    const visibility = document.createElement("small");
    visibility.textContent = isPrivate
      ? "🔒 Thư riêng tư"
      : "🌷 Thư công khai";

    const sender = document.createElement("small");
    sender.textContent = "UID: " + (data.uid || "Không rõ");

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "soft full";
    remove.textContent = "DELETE LETTER";

    remove.addEventListener("click", async event => {
      event.stopPropagation();

      if (currentUser?.uid !== ADMIN_UID) {
        showToast("Bạn không có quyền xóa thư.");
        return;
      }

      if (!confirm("Bạn có chắc muốn xóa thư này không?")) {
        return;
      }

      try {
        await deleteDoc(doc(db, "letterContents", options.id));
        await deleteDoc(doc(db, "letters", options.id));

        showToast("Đã xóa thư.");

        await loadAdminLetters();
        await loadPublicLetters();

      } catch (error) {
        console.error(error);
        showToast("Không thể xóa thư: " + error.code);
      }
    });

    card.append(visibility, sender, remove);
  }

  return card;
}

/* =================================
   PUBLIC LETTERS
================================= */

async function loadPublicLetters() {
  const host = $("#publicLetters");
  if (!host) return;

  host.innerHTML = "<p class='tiny'>Đang tải những chiếc thư... 💗</p>";

  try {
    // Metadata được phép đọc để mọi người thấy cả thiệp riêng tư.
    const metadataQuery = query(
      collection(db, "letters"),
      orderBy("createdAt", "desc")
    );

    const metadataSnapshot = await getDocs(metadataQuery);

    // Chỉ lấy nội dung thư công khai.
    const publicContentQuery = query(
      collection(db, "letterContents"),
      where("visibility", "==", "public")
    );

    const contentSnapshot = await getDocs(publicContentQuery);

    const contentMap = new Map();

    contentSnapshot.forEach(item => {
      contentMap.set(item.id, item.data());
    });

    host.innerHTML = "";

    if (metadataSnapshot.empty) {
      host.innerHTML =
        "<p class='tiny'>Chưa có lời chúc nào. Hãy là người đầu tiên gửi thư nèee 💗</p>";

      $("#publicStatus").textContent = "";
      return;
    }

    metadataSnapshot.forEach(item => {
      const data = item.data();
      const content = contentMap.get(item.id);

      const card = makeLetterCard(
        data,
        content?.message || "",
        { id: item.id }
      );

      host.append(card);
    });

    $("#publicStatus").textContent =
      `Có ${metadataSnapshot.size} chiếc thiệp dành cho Nhiii 💗`;

  } catch (error) {
    console.error("PUBLIC LETTER ERROR:", error);

    host.innerHTML =
      "<p class='tiny'>Không tải được thư. Kiểm tra Firestore Rules nha.</p>";
  }
}

/* =================================
   SEND LETTER
================================= */

$("#letterForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) {
    showToast("Bạn cần đăng nhập trước khi gửi thư nha 💌");
    return;
  }

  const nickname = $("#nickname").value.trim();
  const message = $("#message").value.trim();
  const sticker = $("#sticker").value;

  const visibility = document.querySelector(
    'input[name="visibility"]:checked'
  )?.value;

  if (!nickname || !message) {
    showToast("Điền tên và lời nhắn trước nhaaa 💌");
    return;
  }

  if (nickname.length > 40 || message.length > 1500) {
    showToast("Nội dung vượt quá giới hạn cho phép nha.");
    return;
  }

  if (!["public", "private"].includes(visibility)) {
    showToast("Hãy chọn chế độ hiển thị nha.");
    return;
  }

  const button = $("#letterForm button[type='submit']");
  button.disabled = true;

  try {
    const letterRef = doc(collection(db, "letters"));
    const contentRef = doc(db, "letterContents", letterRef.id);

    const batch = writeBatch(db);

    // Metadata: mọi người có thể xem.
    batch.set(letterRef, {
      uid: currentUser.uid,
      nickname,
      sticker,
      visibility,
      createdAt: serverTimestamp()
    });

    // Nội dung: Rules sẽ bảo vệ thư riêng tư.
    batch.set(contentRef, {
      uid: currentUser.uid,
      message,
      visibility
    });

    await batch.commit();

    $("#letterForm").reset();
    $("#sentMessage").hidden = false;

    showToast("YAYYY!! Chiếc thư đã được gửi đến Nhiii 💌");

    await loadPublicLetters();

  } catch (error) {
    console.error("SEND LETTER ERROR:", error);

    showToast("Chưa gửi được thư: " + error.code);

  } finally {
    button.disabled = !currentUser;
  }
});

/* =================================
   ADMIN
================================= */

$("#adminOpen").addEventListener("click", () => {
  goTo("admin");
});

$("#adminBack").addEventListener("click", () => {
  goTo("end");
});

$("#adminLogin").addEventListener("submit", async event => {
  event.preventDefault();

  const email = $("#adminEmail").value.trim();
  const password = $("#adminPassword").value;

  const button = $("#adminLogin button[type='submit']");
  button.disabled = true;

  $("#adminStatus").textContent = "Đang kiểm tra tài khoản...";

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    if (credential.user.uid !== ADMIN_UID) {
      await signOut(auth);

      $("#adminStatus").textContent =
        "Tài khoản này không có quyền quản trị.";

      return;
    }

    $("#adminStatus").textContent =
      "Đăng nhập Admin thành công! 🔐";

    await loadAdminLetters();

  } catch (error) {
    console.error("ADMIN LOGIN ERROR:", error);

    $("#adminStatus").textContent =
      "Đăng nhập thất bại: " + error.code;

  } finally {
    button.disabled = false;
  }
});

async function loadAdminLetters() {
  if (currentUser?.uid !== ADMIN_UID) return;

  const host = $("#privateLetters");
  host.innerHTML = "<p class='tiny'>Đang tải tất cả thư...</p>";

  try {
    const metadataQuery = query(
      collection(db, "letters"),
      orderBy("createdAt", "desc")
    );

    const contentQuery = query(
      collection(db, "letterContents")
    );

    const [metadataSnapshot, contentSnapshot] = await Promise.all([
      getDocs(metadataQuery),
      getDocs(contentQuery)
    ]);

    const contentMap = new Map();

    contentSnapshot.forEach(item => {
      contentMap.set(item.id, item.data());
    });

    host.innerHTML = "";

    if (metadataSnapshot.empty) {
      host.textContent = "Chưa có thư nào.";
      return;
    }

    metadataSnapshot.forEach(item => {
      const data = item.data();
      const content = contentMap.get(item.id);

      host.append(
        makeLetterCard(
          data,
          content?.message || "Không tìm thấy nội dung thư.",
          {
            admin: true,
            id: item.id
          }
        )
      );
    });

    $("#adminStatus").textContent =
      `Đã tải ${metadataSnapshot.size} chiếc thư.`;

  } catch (error) {
    console.error("ADMIN LETTER ERROR:", error);

    $("#adminStatus").textContent =
      "Không thể tải thư: " + error.code;
  }
}

$("#adminLogout").addEventListener("click", async () => {
  try {
    await signOut(auth);

    $("#privateLetters").innerHTML = "";
    $("#adminStatus").textContent = "Đã đăng xuất.";

    showToast("Đã đăng xuất Admin 💗");
    goTo("end");

  } catch (error) {
    console.error(error);
    showToast("Không thể đăng xuất.");
  }
});

/* =================================
   AUTH STATE
================================= */

onAuthStateChanged(auth, async user => {
  currentUser = user;

  updateVisitorUI();

  if (user?.uid === ADMIN_UID) {
    if (currentScreen === "admin") {
      await loadAdminLetters();
    }
  } else {
    $("#privateLetters").innerHTML = "";
  }

  await loadPublicLetters();
});

/* =================================
   MUSIC
================================= */

const notes = [
  261.63, 329.63, 392, 523.25,
  392, 329.63, 293.66, 349.23,
  440, 587.33, 440, 349.23
];

function playNote(freq) {
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const oscillator = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = freq;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

  oscillator.connect(gain);
  gain.connect(audioCtx.destination);

  oscillator.start(now);
  oscillator.stop(now + 0.95);
}

$("#musicToggle").addEventListener("click", async () => {
  try {
    if (!musicOn) {
      audioCtx = audioCtx ||
        new (window.AudioContext || window.webkitAudioContext)();

      await audioCtx.resume();

      musicOn = true;

      $("#musicToggle").textContent = "♫ PAUSE MUSIC";
      $("#musicToggle").setAttribute("aria-pressed", "true");

      playNote(notes[noteIndex++ % notes.length]);

      musicTimer = setInterval(() => {
        playNote(notes[noteIndex++ % notes.length]);
      }, 480);

    } else {
      musicOn = false;

      clearInterval(musicTimer);

      $("#musicToggle").textContent = "♫ PLAY MUSIC";
      $("#musicToggle").setAttribute("aria-pressed", "false");
    }
  } catch (error) {
    console.error("MUSIC ERROR:", error);
  }
});

/* =================================
   RESTART
================================= */

$("#restart").addEventListener("click", () => {
  qIndex = 0;
  score = 0;
  answered = false;

  $("#scoreResult").hidden = true;
  $("#blow").disabled = false;
  $("#blow").textContent = "BLOW THE CANDLES ♡";
  $("#flames").hidden = false;
  $("#wishResult").hidden = true;

  renderQuestion();
  goTo("intro");
});

/* =================================
   START
================================= */

createVisitorAuthUI();

$("#letterForm").hidden = true;

goTo("intro");
