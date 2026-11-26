let audioCtx = null; // module-level — play() sets it, stop() reads it

export const music = {
musicName: 'My Room Music',
play(scene) {
audioCtx = new (window.AudioContext || window.webkitAudioContext)();
audioCtx.resume();

const scale = [90.00, 95.30, 110.00, 123.47, 130.81, 146.83, 164.81, 196.00];
let step = 0;
let isRunning = true;
let timerId = null;

function runSequence() {
  if (!isRunning || !audioCtx || audioCtx.state === 'closed') return;

  const now = audioCtx.currentTime;

  // Heavy industrial combat bassline
  const bassNotes = [0, 0, 2, 3, 0, 0, 4, 1];
  const freq = scale[bassNotes[step % bassNotes.length]];
  playHeavySynth(now, freq, 0.4);

  // Random vehicle engine roars or mechanical revs
  if (step % 8 === 0) {
    playVehicleEngine(now);
  }

  // Random gunfire bursts / explosions
  if (step % 5 === 0 || step % 13 === 0) {
    playGunfire(now);
  }

  step++;
}

function playHeavySynth(time, freq, volume) {
  if (!audioCtx || audioCtx.state === 'closed') return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freq, time);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1800, time);
  filter.frequency.exponentialRampToValueAtTime(200, time + 0.15);

  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(time);
  osc.stop(time + 0.2);
}

function playVehicleEngine(time) {
  if (!audioCtx || audioCtx.state === 'closed') return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(55, time);
  osc.frequency.linearRampToValueAtTime(110, time + 0.3);

  gain.gain.setValueAtTime(0.25, time);
  gain.gain.linearRampToValueAtTime(0.0001, time + 0.4);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(time);
  osc.stop(time + 0.4);
}

function playGunfire(time) {
  if (!audioCtx || audioCtx.state === 'closed') return;
  const bufferSize = audioCtx.sampleRate * 0.2;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1);
  }

  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(800, time);
  filter.frequency.linearRampToValueAtTime(100, time + 0.2);

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.5, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  noise.start(time);
}

timerId = setInterval(runSequence, 80);

scene.events?.on('shutdown', () => {
  isRunning = false;
  clearInterval(timerId);
});
},
stop(scene) {
audioCtx?.close();
audioCtx = null;
},
};