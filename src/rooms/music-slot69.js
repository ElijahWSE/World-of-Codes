let audioCtx = null;

export const music = {
musicName: 'My Room Music',
play(scene) {
audioCtx = new (window.AudioContext || window.webkitAudioContext)();
audioCtx.resume();

```
const notes = { E5: 659.25, G5: 783.99, C6: 1046.50, A5: 880.00, F5: 698.46, D5: 587.33 };
const melody = [
  [notes.E5, 150], [notes.E5, 150], [0, 150], [notes.E5, 150], [0, 150], 
  [notes.C6, 150], [notes.E5, 150], [0, 150], [notes.G5, 300]
];

let step = 0;
const playNext = () => {
  if (!audioCtx) return;
  const [freq, duration] = melody[step % melody.length];
  if (freq > 0) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (duration / 1000));
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + (duration / 1000));
  }
  step++;
  setTimeout(playNext, duration + 50);
};
playNext();

```

},
stop(scene) {
audioCtx?.close();
audioCtx = null;
},
};