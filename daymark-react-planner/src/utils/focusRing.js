let audioContext = null;
let ringInterval = null;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!audioContext || audioContext.state === "closed") {
    try {
      audioContext = new AudioContextClass();
    } catch {
      return null;
    }
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }

  return audioContext;
}

function scheduleTone(context, startsAt, frequency, duration, volume) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, startsAt);
  gain.gain.setValueAtTime(0.0001, startsAt);
  gain.gain.exponentialRampToValueAtTime(volume, startsAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startsAt + duration);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(startsAt);
  oscillator.stop(startsAt + duration + 0.03);
}

function playRingPulse(context) {
  const startsAt = context.currentTime + 0.01;
  scheduleTone(context, startsAt, 880, 0.16, 0.18);
  scheduleTone(context, startsAt + 0.22, 660, 0.18, 0.16);
}

// Browsers require a user gesture before audio can play. Call this from a
// click handler so the chime is ready when a phase finishes later.
export function primeFocusAudio() {
  const context = getAudioContext();
  if (!context) return;

  try {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.01);
  } catch {
    // Audio is optional; focus mode should keep working without it.
  }
}

export function startFocusRing() {
  const context = getAudioContext();
  if (!context) return;

  stopFocusRing();
  playRingPulse(context);
  ringInterval = window.setInterval(() => playRingPulse(context), 1100);
}

export function stopFocusRing() {
  if (ringInterval !== null) {
    window.clearInterval(ringInterval);
    ringInterval = null;
  }
}
