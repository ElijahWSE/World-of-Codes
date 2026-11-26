let audioCtx = null;

export const music = {
musicName: 'My Room Music',
play(scene) {
audioCtx = new (window.AudioContext || window.webkitAudioContext)();
audioCtx.resume();

```
let nextNoteTime = audioCtx.currentTime;
let currentStep = 0;
const tempo = 117;
const secondsPerBeat = 60.0 / tempo;

const bassPattern = [46.25, 0, 46.25, 69.30, 0, 46.25, 82.41, 77.78];
const melodyPattern = [0, 466.16, 0, 0, 554.37, 0, 698.46, 0];

function createBass(freq, time) {
  if (freq === 0) return;
  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, time);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(200, time);
  gainNode.gain.setValueAtTime(0.05, time);
  gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

  osc.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  osc.start(time);
  osc.stop(time + 0.15);
}

function createMelody(freq, time) {
  if (freq === 0) return;
  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, time);
  gainNode.gain.setValueAtTime(0.02, time);
  gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  osc.start(time);
  osc.stop(time + 0.3);
}

function scheduler() {
  if (!audioCtx) return;
  while (nextNoteTime < audioCtx.currentTime + 0.1) {
    createBass(bassPattern[currentStep], nextNoteTime);
    createMelody(melodyPattern[currentStep], nextNoteTime);
    nextNoteTime += secondsPerBeat / 4;
    currentStep = (currentStep + 1) % bassPattern.length;
  }
  setTimeout(scheduler, 25);
}

scheduler();

```

},
stop(scene) {
audioCtx?.close();
audioCtx = null;
},
};
eof