// room.js

class JungleMusicGenerator {
    constructor() {
        this.audioCtx = null;
        this.isPlaying = false;
        this.ambientInterval = null;
        this.melodyInterval = null;
        this.rainNode = null;
        this.masterGain = null;

        // F minor pentatonic scale frequencies
        this.notes = [174.61, 207.65, 233.08, 261.63, 311.13, 349.23, 415.30];
    }

    async play() {
        if (this.isPlaying) return;
        
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!this.audioCtx) {
            this.audioCtx = new AudioContextClass();
        }

        if (this.audioCtx.state === 'suspended') {
            await this.audioCtx.resume();
        }

        // --- MAXIMUM LOUDNESS CHAIN ---
        // 1. Master Volume Boost
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.setValueAtTime(2.5, this.audioCtx.currentTime); // 250% base volume boost

        // 2. Dynamic Compressor Node (Prevents distortion while maximizing perceived loudness)
        const compressor = this.audioCtx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-12, this.audioCtx.currentTime);
        compressor.knee.setValueAtTime(0, this.audioCtx.currentTime);
        compressor.ratio.setValueAtTime(20, this.audioCtx.currentTime); // Heavy compression for high output
        compressor.attack.setValueAtTime(0.003, this.audioCtx.currentTime);
        compressor.release.setValueAtTime(0.25, this.audioCtx.currentTime);

        // Route Master -> Compressor -> Speakers
        this.masterGain.connect(compressor);
        compressor.connect(this.audioCtx.destination);

        // 3. Rain/Jungle Atmosphere Buffer (Louder white noise)
        const bufferSize = this.audioCtx.sampleRate * 2;
        const noiseBuffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = this.audioCtx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(600, this.audioCtx.currentTime); // Slightly brighter for more presence

        const rainGain = this.audioCtx.createGain();
        rainGain.gain.setValueAtTime(0.25, this.audioCtx.currentTime); // Much louder rain bed

        whiteNoise.connect(filter);
        filter.connect(rainGain);
        rainGain.connect(this.masterGain);
        whiteNoise.start();
        this.rainNode = whiteNoise;

        // 4. Chords & Melody Loops
        this._playPadChord();
        this.ambientInterval = setInterval(() => this._playPadChord(), 12000);

        this._playRandomNote();
        this.melodyInterval = setInterval(() => this._playRandomNote(), 3500);

        this.isPlaying = true;
    }

    stop() {
        if (!this.isPlaying) return;

        if (this.rainNode) {
            try {
                this.rainNode.stop();
                this.rainNode.disconnect();
            } catch (e) {}
        }
        clearInterval(this.ambientInterval);
        clearInterval(this.melodyInterval);

        if (this.audioCtx && this.audioCtx.state !== 'closed') {
            this.audioCtx.close();
        }
        this.audioCtx = null;
        this.isPlaying = false;
    }

    _playPadChord() {
        if (!this.audioCtx || this.audioCtx.state !== 'running') return;
        let rootIndex = Math.floor(Math.random() * 4);
        let chordNotes = [this.notes[rootIndex], this.notes[rootIndex + 2], this.notes[rootIndex + 3]];

        chordNotes.forEach(freq => {
            let osc = this.audioCtx.createOscillator();
            let gain = this.audioCtx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);

            // Boosted chord gain envelope
            gain.gain.setValueAtTime(0, this.audioCtx.currentTime);
            gain.gain.linearRampToValueAtTime(0.2, this.audioCtx.currentTime + 4);
            gain.gain.linearRampToValueAtTime(0, this.audioCtx.currentTime + 11);

            osc.connect(gain);
            gain.connect(this.masterGain);

            osc.start(this.audioCtx.currentTime);
            osc.stop(this.audioCtx.currentTime + 12);
        });
    }

    _playRandomNote() {
        if (!this.audioCtx || this.audioCtx.state !== 'running') return;
        if (Math.random() > 0.75) return;

        let osc = this.audioCtx.createOscillator();
        let gain = this.audioCtx.createGain();
        let freq = this.notes[Math.floor(Math.random() * this.notes.length)] * 1.5;

        // Use 'square' or 'triangle' wave for sharper, easily distinguishable frequencies
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);

        // Boosted note gain envelope
        gain.gain.setValueAtTime(0, this.audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0.25, this.audioCtx.currentTime + 0.5);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.audioCtx.currentTime + 3);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(this.audioCtx.currentTime);
        osc.stop(this.audioCtx.currentTime + 3.2);
    }
}

export const music = {
    musicName: "Jungle Ambient Theme (Max Loudness)",
    generator: new JungleMusicGenerator(),
    play() {
        this.generator.play();
    },
    stop() {
        this.generator.stop();
    }
};