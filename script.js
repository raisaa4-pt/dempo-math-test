const questions = [
  { text: "9 + 7", answer: 16 },
  { text: "15 - 8", answer: 7 },
  { text: "6 × 4", answer: 24 },
  { text: "36 ÷ 6", answer: 6 },
  { text: "12 + 19", answer: 31 },
  { text: "25 - 17", answer: 8 },
  { text: "7 × 8", answer: 56 },
  { text: "81 ÷ 9", answer: 9 },
  { text: "14 + 28", answer: 42 },
  { text: "50 - 23", answer: 27 },
  { text: "13 + 26", answer: 39 },
  { text: "45 - 19", answer: 26 },
  { text: "9 × 7", answer: 63 },
  { text: "72 ÷ 8", answer: 9 },
  { text: "18 + 24", answer: 42 },
  { text: "60 - 27", answer: 33 },
  { text: "8 × 6", answer: 48 },
  { text: "96 ÷ 12", answer: 8 },
  { text: "17 + 35", answer: 52 },
  { text: "100 - 46", answer: 54 }
];

const TEST_DURATION_SECONDS = 180;

let currentIndex = 0;
let correctCount = 0;
let wrongCount = 0;
let leaveCount = 0;
let logs = [];
let questionAttempts = {};
let currentAnswer = "";
let remainingSeconds = TEST_DURATION_SECONDS;
let timerId = null;
let testFinished = false;
let resumeTimeoutId = null;

const questionText = document.getElementById("questionText");
const questionNumber = document.getElementById("questionNumber");
const progress = document.getElementById("progress");
const answerDisplay = document.getElementById("answerDisplay");
const feedback = document.getElementById("feedback");
const submitBtn = document.getElementById("submitBtn");
const timer = document.getElementById("timer");
const testScreen = document.getElementById("testScreen");
const resultScreen = document.getElementById("resultScreen");
const antiCheatOverlay = document.getElementById("antiCheatOverlay");

function now() {
  return new Date().toLocaleString("id-ID");
}

function addLog(type, detail) {
  logs.push({ time: now(), type, detail });
}

function renderQuestion() {
  if (testFinished) return;

  const q = questions[currentIndex];
  questionText.textContent = q.text;
  questionNumber.textContent = currentIndex + 1;
  progress.textContent = `${currentIndex + 1} / ${questions.length}`;
  currentAnswer = "";
  updateAnswerDisplay();
  feedback.textContent = "";
  feedback.className = "feedback";
}

function updateAnswerDisplay() {
  answerDisplay.textContent = currentAnswer === "" ? "_" : currentAnswer;
}

function addDigit(digit) {
  if (testFinished) return;
  if (currentAnswer.length >= 6) return;
  currentAnswer += digit;
  updateAnswerDisplay();
  addLog("INPUT", `Soal ${currentIndex + 1}: menekan angka ${digit}`);
}

function deleteDigit() {
  if (testFinished) return;
  if (currentAnswer.length === 0) return;
  const removed = currentAnswer.slice(-1);
  currentAnswer = currentAnswer.slice(0, -1);
  updateAnswerDisplay();
  addLog("INPUT", `Soal ${currentIndex + 1}: menghapus angka ${removed}`);
}

function clearAnswer() {
  if (testFinished) return;
  currentAnswer = "";
  updateAnswerDisplay();
  addLog("INPUT", `Soal ${currentIndex + 1}: jawaban dihapus`);
}

function handleKeypad(key) {
  if (key === "clear") deleteDigit();
  else if (key === "clear-all") clearAnswer();
  else addDigit(key);
}

function submitAnswer() {
  if (testFinished) return;

  const raw = currentAnswer.trim();
  if (raw === "") {
    feedback.textContent = "Isi jawaban dulu ya.";
    feedback.className = "feedback error";
    addLog("EMPTY", `Soal ${currentIndex + 1}: peserta menekan Jawab tanpa jawaban.`);
    return;
  }

  const userAnswer = Number(raw);
  const q = questions[currentIndex];
  questionAttempts[currentIndex] = (questionAttempts[currentIndex] || 0) + 1;
  const attempt = questionAttempts[currentIndex];

  if (userAnswer === q.answer) {
    correctCount++;
    addLog(
      "CORRECT",
      `Soal ${currentIndex + 1}: jawaban ${userAnswer} benar (percobaan ke-${attempt}).`
    );

    feedback.textContent = "✓ Benar!";
    feedback.className = "feedback success";

    setTimeout(() => {
      if (!testFinished) nextQuestion();
    }, 300);
  } else {
    wrongCount++;
    addLog(
      "WRONG",
      `Soal ${currentIndex + 1}: menjawab ${userAnswer}, seharusnya ${q.answer} (percobaan ke-${attempt}).`
    );

    feedback.textContent = "✕ Salah. Coba lagi soal ini.";
    feedback.className = "feedback error";
    currentAnswer = "";
    updateAnswerDisplay();
  }
}

function nextQuestion() {
  if (currentIndex >= questions.length - 1) {
    finishTest("completed");
    return;
  }

  currentIndex++;
  renderQuestion();
}

function updateTimer() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  timer.textContent = `${minutes}:${String(seconds).padStart(2, "0")}`;

  if (remainingSeconds <= 30) {
    timer.classList.add("timer-warning");
  }
}

function startTimer() {
  updateTimer();
  timerId = setInterval(() => {
    if (testFinished) return;

    remainingSeconds--;
    updateTimer();

    if (remainingSeconds <= 0) {
      clearInterval(timerId);
      addLog("TIMEOUT", "Waktu 3 menit habis. Test otomatis diselesaikan.");
      finishTest("timeout");
    }
  }, 1000);
}

function finishTest(reason) {
  if (testFinished) return;
  testFinished = true;

  if (timerId) clearInterval(timerId);
  if (resumeTimeoutId) clearTimeout(resumeTimeoutId);

  if (reason === "completed") {
    addLog("FINISH", "Peserta menyelesaikan seluruh 20 soal sebelum waktu habis.");
  }

  testScreen.classList.add("hidden");
  resultScreen.classList.remove("hidden");

  const percentage = Math.round((correctCount / questions.length) * 100);
  document.getElementById("scoreText").textContent =
    `Nilai: ${percentage} / 100 (${correctCount} dari ${questions.length} benar)`;

  document.getElementById("correctCount").textContent = correctCount;
  document.getElementById("wrongCount").textContent = wrongCount;
  document.getElementById("leaveCount").textContent = leaveCount;
  document.getElementById("finishReason").textContent =
    reason === "timeout"
      ? "Waktu habis. Jawaban yang sudah masuk tetap tercatat."
      : "Semua soal berhasil dikerjakan.";

  renderLogs();
}

function renderLogs() {
  const list = document.getElementById("logList");

  if (logs.length === 0) {
    list.innerHTML = "<p>Belum ada activity log.</p>";
    return;
  }

  list.innerHTML = logs.map(log => {
    let className = "correct";
    if (log.type === "WRONG" || log.type === "LEAVE" || log.type === "TIMEOUT") className = "wrong";
    if (log.type === "INPUT" || log.type === "EMPTY") className = "input";

    return `
      <div class="log-item">
        <div>
          <span class="tag ${className}">${escapeHtml(log.type)}</span>
          <div>${escapeHtml(log.detail)}</div>
        </div>
        <small>${escapeHtml(log.time)}</small>
      </div>
    `;
  }).join("");
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Event delegation: tombol keypad tetap bekerja walaupun layout berubah.
document.getElementById("keypad").addEventListener("click", event => {
  const button = event.target.closest(".key");
  if (!button) return;
  handleKeypad(button.dataset.key);
});

submitBtn.addEventListener("click", submitAnswer);

document.getElementById("showLogBtn").addEventListener("click", () => {
  document.getElementById("logPanel").classList.toggle("hidden");
});

// Catat ketika peserta meninggalkan tab/window.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !testFinished) {
    leaveCount++;
    addLog("LEAVE", `Peserta meninggalkan halaman/tab saat berada di soal ${currentIndex + 1}.`);
    antiCheatOverlay.classList.remove("hidden");
  }
});

document.getElementById("resumeBtn").addEventListener("click", () => {
  antiCheatOverlay.classList.add("hidden");
  addLog("RETURN", `Peserta kembali ke halaman test pada soal ${currentIndex + 1}.`);
});

// Shortcut/copy deterrent sederhana. Tidak bisa menjamin screenshot OS-level 100%.
document.addEventListener("contextmenu", event => event.preventDefault());
document.addEventListener("copy", event => event.preventDefault());
document.addEventListener("cut", event => event.preventDefault());
document.addEventListener("paste", event => event.preventDefault());

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();
  const blocked =
    event.key === "PrintScreen" ||
    (event.ctrlKey && event.shiftKey && ["i", "j", "c"].includes(key)) ||
    (event.ctrlKey && ["u", "s", "p"].includes(key)) ||
    (event.metaKey && event.shiftKey && ["3", "4", "5"].includes(key));

  if (blocked) {
    event.preventDefault();
    addLog("SECURITY", "Shortcut browser/capture terdeteksi.");
  }
});

renderQuestion();
startTimer();
