function initializeApp() {}

function startTimer() {}

const WORK_DURATION_SECONDS = 25 * 60;
const BREAK_DURATION_SECONDS = 5 * 60;
const COMPLETED_SESSIONS_STORAGE_KEY = "completedSessions";

let remainingSeconds = WORK_DURATION_SECONDS;
let timerInterval = null;
let currentPhase = "Work";
let audioContext = null;
let completedSessions = 0;

function initializeApp() {
  document
    .getElementById("start-button")
    .addEventListener("click", () => {
      playClickSound();
      startTimer();
    });
  document
    .getElementById("pause-button")
    .addEventListener("click", () => {
      playClickSound();
      pauseTimer();
    });
  document
    .getElementById("resume-button")
    .addEventListener("click", () => {
      playClickSound();
      startTimer();
    });
  document
    .getElementById("reset-button")
    .addEventListener("click", () => {
      playClickSound();
      resetTimer();
    });
  completedSessions = loadCompletedSessions();
  renderCompletedSessions();
  renderTimer();
  updateProgress();
}

function startTimer() {
  if (timerInterval !== null || remainingSeconds === 0) {
    return;
  }

  timerInterval = setInterval(tick, 1000);
  document.getElementById("pause-button").disabled = false;
  document.getElementById("resume-button").disabled = true;
  document.getElementById("reset-button").disabled = false;
}

function pauseTimer() {
  if (timerInterval === null) {
    return;
  }

  clearInterval(timerInterval);
  timerInterval = null;
  document.getElementById("pause-button").disabled = true;
  document.getElementById("resume-button").disabled = false;
}

function resetTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  remainingSeconds = getPeriodDuration();
  document.getElementById("mode-label").textContent = currentPhase;
  renderTimer();
  updateProgress();
  document.getElementById("pause-button").disabled = true;
  document.getElementById("resume-button").disabled = true;
  document.getElementById("reset-button").disabled = true;
}

function tick() {
  remainingSeconds -= 1;

  if (remainingSeconds === 0) {
    completePeriod();
  }

  renderTimer();
  updateProgress();
}

function completePeriod() {
  if (currentPhase === "Work") {
    completedSessions += 1;
    saveCompletedSessions(completedSessions);
    renderCompletedSessions();
  }

  currentPhase = currentPhase === "Work" ? "Break" : "Work";
  remainingSeconds = getPeriodDuration();
  document.getElementById("mode-label").textContent = currentPhase;
  playTransitionSound();
}

function renderTimer() {
  const minutes = Math.floor(remainingSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (remainingSeconds % 60).toString().padStart(2, "0");

  document.getElementById("timer-display").textContent = `${minutes}:${seconds}`;
}

function updateProgress() {
  const circumference = 2 * Math.PI * 108;
  const progress = remainingSeconds / getPeriodDuration();
  const progressValue = document.querySelector(".progress-ring__value");
  const progressRing = document.getElementById("progress-ring");

  progressValue.style.strokeDashoffset = `${circumference * (1 - progress)}`;
  progressRing.setAttribute("aria-valuenow", Math.round(progress * 100));
}

function getPeriodDuration() {
  return currentPhase === "Break"
    ? BREAK_DURATION_SECONDS
    : WORK_DURATION_SECONDS;
}

function loadCompletedSessions() {
  const savedCount = localStorage.getItem(COMPLETED_SESSIONS_STORAGE_KEY);

  if (savedCount === null) {
    return 0;
  }

  const count = Number(savedCount);
  return Number.isSafeInteger(count) && count >= 0 ? count : 0;
}

function saveCompletedSessions(count) {
  localStorage.setItem(COMPLETED_SESSIONS_STORAGE_KEY, count.toString());
}

function renderCompletedSessions() {
  document.getElementById("session-count").textContent =
    completedSessions.toString();
}

function playClickSound() {
  playTone(1000, 0.08, "square");
}

function playTransitionSound() {
  const frequency = currentPhase === "Break" ? 660 : 880;
  playTone(frequency, 0.18, "sine");
}

function playTone(frequency, duration, waveform) {
  if (audioContext === null) {
    const AudioContextConstructor =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextConstructor) {
      console.error("Web Audio API is not supported in this browser.");
      return;
    }

    try {
      audioContext = new AudioContextConstructor();
    } catch (error) {
      console.error("Unable to create an audio context for a timer sound:", error);
      return;
    }
  }

  const play = () => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const startTime = audioContext.currentTime;

    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.12, startTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  };

  if (audioContext.state !== "running") {
    audioContext.resume().then(play).catch((error) => {
      console.error("Unable to resume audio for a timer sound:", error);
    });
    return;
  }

  play();
}

initializeApp();
