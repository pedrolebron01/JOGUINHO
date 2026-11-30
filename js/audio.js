/**
 * TRUCO BRASIL — REIS DA MESA
 * js/audio.js — Sistema Completo de Áudio com Síntese Procedural e Vozes Brasileiras
 */

export class AudioSystem {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;
        this.voiceGain = null;

        this.masterVolume = 0.8;
        this.musicVolume = 0.5;
        this.sfxVolume = 0.9;
        this.voiceVolume = 1.0;
        this.muted = false;

        this.initialized = false;
        this.ambientMusicPlaying = false;
        this.ambientMusicInterval = null;

        // Voz pt-BR do navegador
        this.ptBrVoice = null;
        this.initSpeech();
    }

    /**
     * Inicializa o AudioContext após interação do usuário
     */
    init() {
        if (this.initialized) return;

        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContextClass();

            this.masterGain = this.ctx.createGain();
            this.musicGain = this.ctx.createGain();
            this.sfxGain = this.ctx.createGain();
            this.voiceGain = this.ctx.createGain();

            this.updateVolumes();

            this.musicGain.connect(this.masterGain);
            this.sfxGain.connect(this.masterGain);
            this.voiceGain.connect(this.masterGain);
            this.masterGain.connect(this.ctx.destination);

            this.initialized = true;

            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        } catch (e) {
            console.warn('Web Audio API não suportada ou bloqueada:', e);
        }
    }

    ensureContext() {
        if (!this.initialized) {
            this.init();
        } else if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    updateVolumes() {
        if (!this.masterGain) return;
        const targetMaster = this.muted ? 0 : this.masterVolume;
        this.masterGain.gain.setValueAtTime(targetMaster, this.ctx.currentTime);
        this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
        this.voiceGain.gain.setValueAtTime(this.voiceVolume, this.ctx.currentTime);
    }

    setMasterVolume(v) {
        this.masterVolume = Math.max(0, Math.min(1, v));
        this.updateVolumes();
    }

    setMusicVolume(v) {
        this.musicVolume = Math.max(0, Math.min(1, v));
        this.updateVolumes();
    }

    setSfxVolume(v) {
        this.sfxVolume = Math.max(0, Math.min(1, v));
        this.updateVolumes();
    }

    setVoiceVolume(v) {
        this.voiceVolume = Math.max(0, Math.min(1, v));
        this.updateVolumes();
    }

    toggleMute() {
        this.muted = !this.muted;
        this.updateVolumes();
        return this.muted;
    }

    /**
     * Efeito Sonoro: Bater carta na mesa (slap na madeira)
     */
    playCardSlap(power = 1.0) {
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;

        // 1. Ruído branco para o estalo da carta
        const bufferSize = this.ctx.sampleRate * 0.08;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = this.ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;

        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.value = 800;

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.7 * power, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        whiteNoise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.sfxGain);

        whiteNoise.start(now);
        whiteNoise.stop(now + 0.08);

        // 2. Ressonância grave do impacto da madeira
        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.12);

        oscGain.gain.setValueAtTime(0.6 * power, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(oscGain);
        oscGain.connect(this.sfxGain);

        osc.start(now);
        osc.stop(now + 0.12);
    }

    /**
     * Efeito Sonoro: Deslizar/distribuir carta (whoosh rápido)
     */
    playCardSlide() {
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const duration = 0.15;
        const bufferSize = this.ctx.sampleRate * duration;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 3.0;
        filter.frequency.setValueAtTime(1200, now);
        filter.frequency.exponentialRampToValueAtTime(400, now + duration);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        noise.start(now);
        noise.stop(now + duration);
    }

    /**
     * Efeito Sonoro: Embaralhar cartas
     */
    playShuffle() {
        this.ensureContext();
        if (!this.ctx) return;

        for (let i = 0; i < 7; i++) {
            setTimeout(() => {
                this.playCardSlide();
            }, i * 65);
        }
    }

    /**
     * Efeito Sonoro: Impacto dramático de Truco! (Sub-bass drop cinematográfico)
     */
    playTrucoBoom() {
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;

        // Sub-bass oscillator
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(130, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.8);

        // Low-pass filter para corpo quente e pesado
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(350, now);
        filter.frequency.exponentialRampToValueAtTime(80, now + 0.8);

        gain.gain.setValueAtTime(0.9, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now);
        osc.stop(now + 0.9);

        // Som adicional de soco na mesa
        this.playCardSlap(1.5);
    }

    /**
     * Efeito Sonoro: Fanfarra de Vitória
     */
    playVictoryFanfare() {
        this.ensureContext();
        if (!this.ctx) return;

        const notes = [
            { freq: 261.63, time: 0.0, dur: 0.15 }, // C4
            { freq: 329.63, time: 0.15, dur: 0.15 }, // E4
            { freq: 392.00, time: 0.30, dur: 0.15 }, // G4
            { freq: 523.25, time: 0.45, dur: 0.60 }  // C5
        ];

        const now = this.ctx.currentTime;
        for (const n of notes) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.value = n.freq;

            gain.gain.setValueAtTime(0.5, now + n.time);
            gain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.dur);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(now + n.time);
            osc.stop(now + n.time + n.dur);
        }
    }

    /**
     * Efeito Sonoro: Derrota
     */
    playDefeatSound() {
        this.ensureContext();
        if (!this.ctx) return;

        const notes = [
            { freq: 392.00, time: 0.0, dur: 0.3 }, // G4
            { freq: 369.99, time: 0.25, dur: 0.3 }, // F#4
            { freq: 349.23, time: 0.50, dur: 0.3 }, // F4
            { freq: 311.13, time: 0.75, dur: 0.7 }  // Eb4
        ];

        const now = this.ctx.currentTime;
        for (const n of notes) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.value = n.freq;

            gain.gain.setValueAtTime(0.4, now + n.time);
            gain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.dur);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(now + n.time);
            osc.stop(now + n.time + n.dur);
        }
    }

    /**
     * Efeito Sonoro: Clique de botão da UI
     */
    playButtonClick() {
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.05);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now);
        osc.stop(now + 0.05);
    }

    /**
     * Música Ambiente Procedural (Ritmo suave de violão e bossa/choro)
     */
    startAmbientMusic() {
        if (this.ambientMusicPlaying) return;
        this.ambientMusicPlaying = true;
        this.ensureContext();

        // Acordes de violão brasileiro suave: Dm9, G13, Cmaj7, A7(b13)
        const chordProgression = [
            [293.66, 349.23, 440.00, 659.25], // Dm9
            [196.00, 329.63, 440.00, 523.25], // G13
            [261.63, 329.63, 392.00, 493.88], // Cmaj7
            [220.00, 349.23, 440.00, 554.37]  // A7(b13)
        ];

        let chordIndex = 0;

        const playChord = () => {
            if (!this.ambientMusicPlaying || !this.ctx) return;

            const chord = chordProgression[chordIndex];
            chordIndex = (chordIndex + 1) % chordProgression.length;

            const now = this.ctx.currentTime;
            chord.forEach((freq, noteIdx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'triangle';
                osc.frequency.value = freq;

                // Dedilhado suave
                const startOffset = noteIdx * 0.08;
                gain.gain.setValueAtTime(0.001, now + startOffset);
                gain.gain.linearRampToValueAtTime(0.12, now + startOffset + 0.06);
                gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + 1.6);

                osc.connect(gain);
                gain.connect(this.musicGain);

                osc.start(now + startOffset);
                osc.stop(now + startOffset + 1.8);
            });
        };

        playChord();
        this.ambientMusicInterval = setInterval(playChord, 2200);
    }

    stopAmbientMusic() {
        this.ambientMusicPlaying = false;
        if (this.ambientMusicInterval) {
            clearInterval(this.ambientMusicInterval);
            this.ambientMusicInterval = null;
        }
    }

    /**
     * Inicializa o sintetizador de voz (SpeechSynthesis)
     */
    initSpeech() {
        if ('speechSynthesis' in window) {
            const loadVoices = () => {
                const voices = window.speechSynthesis.getVoices();
                this.ptBrVoice = voices.find(v => v.lang.startsWith('pt')) || null;
            };

            loadVoices();
            if (window.speechSynthesis.onvoiceschanged !== undefined) {
                window.speechSynthesis.onvoiceschanged = loadVoices;
            }
        }
    }

    /**
     * Fala uma frase com voz brasileira
     * @param {string} text - Texto em português
     * @param {number} pitch - 0.7 a 1.4
     * @param {number} rate - 0.9 a 1.2
     */
    speak(text, pitch = 1.0, rate = 1.05) {
        if (!('speechSynthesis' in window) || this.muted || this.voiceVolume <= 0.05) return;

        try {
            // Cancela fala anterior se houver
            window.speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'pt-BR';
            if (this.ptBrVoice) {
                utterance.voice = this.ptBrVoice;
            }
            utterance.volume = this.voiceVolume * this.masterVolume;
            utterance.pitch = pitch;
            utterance.rate = rate;

            window.speechSynthesis.speak(utterance);
        } catch (e) {
            console.warn('Erro ao reproduzir voz:', e);
        }
    }
}
