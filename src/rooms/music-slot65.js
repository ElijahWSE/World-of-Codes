let audioCtx = null;

export const music = {
musicName: 'My Room Music',
play(scene) {
if (audioCtx) return;
audioCtx = new (window.AudioContext || window.webkitAudioContext)();
audioCtx.resume();

const tempo = 118;
const secondsPerBeat = 60 / tempo;
let nextTick = audioCtx.currentTime;

const noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.1, audioCtx.sampleRate);
const data = noiseBuffer.getChannelData(0);
for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

const playKick = (time) => {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.frequency.setValueAtTime(150, time);
  osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
  gain.gain.setValueAtTime(0.1, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(time);
  osc.stop(time + 0.5);
};

const playHiHat = (time) => {
  const node = audioCtx.createBufferSource();
  node.buffer = noiseBuffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 7000;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.05, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
  node.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  node.start(time);
};

const playBass = (time, note) => {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(note, time);
  gain.gain.setValueAtTime(0.05, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(time);
  osc.stop(time + 0.3);
};

const scheduler = () => {
  while (nextTick < audioCtx.currentTime + 0.1) {
    const beatIndex = Math.round(nextTick / (secondsPerBeat / 2));
    if (beatIndex % 2 === 0) playKick(nextTick);
    if (beatIndex % 2 === 1) playHiHat(nextTick);
    if (beatIndex % 4 === 0) playBass(nextTick, 55);
    nextTick += secondsPerBeat / 2;
  }
  if (audioCtx) setTimeout(scheduler, 50);
};
scheduler();
},
stop(scene) {
audioCtx?.close();
audioCtx = null;
},
};