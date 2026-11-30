/**
 * TRUCO BRASIL — REIS DA MESA
 * js/bundle.js — Pacote Unificado e Universal
 * Correção: Visualização 3D nítida das cartas na mesa, orientação flat, 
 * correção do loop de Truco da IA e HUD central com histórico da rodada.
 */

(function () {
    'use strict';

    const THREE = window.THREE || (typeof window !== 'undefined' ? window.THREE : null);

    /* ========================================================
       1. CARTAS E BARALHO (cards.js)
       ======================================================== */
    const SUITS = {
        PAUS: 'paus',       // Zap (Manilha mais forte)
        COPAS: 'copas',     // Copeta
        ESPADAS: 'espadas', // Espadilha
        OUROS: 'ouros'      // Picafumo (Manilha menos forte)
    };

    const SUIT_SYMBOLS = {
        [SUITS.PAUS]: '♣',
        [SUITS.COPAS]: '♥',
        [SUITS.ESPADAS]: '♠',
        [SUITS.OUROS]: '♦'
    };

    const SUIT_COLORS = {
        [SUITS.PAUS]: '#111111',
        [SUITS.COPAS]: '#d32f2f',
        [SUITS.ESPADAS]: '#111111',
        [SUITS.OUROS]: '#d32f2f'
    };

    const SEQUENCE = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];

    const BASE_STRENGTH = {
        '4': 1, '5': 2, '6': 3, '7': 4, 'Q': 5,
        'J': 6, 'K': 7, 'A': 8, '2': 9, '3': 10
    };

    const MANILHA_SUIT_STRENGTH = {
        [SUITS.OUROS]: 100,
        [SUITS.ESPADAS]: 101,
        [SUITS.COPAS]: 102,
        [SUITS.PAUS]: 103
    };

    class Card {
        constructor(value, suit, covered = false) {
            this.value = String(value).toUpperCase();
            this.suit = suit.toLowerCase();
            this.covered = covered;
            this.id = `${this.value}_${this.suit}`;
        }

        getDisplayValue() {
            return this.covered ? '?' : this.value;
        }

        getSuitSymbol() {
            return this.covered ? '' : (SUIT_SYMBOLS[this.suit] || '');
        }

        getSuitColor() {
            return SUIT_COLORS[this.suit] || '#111111';
        }

        isManilha(viraCard) {
            if (!viraCard) return false;
            const viraIdx = SEQUENCE.indexOf(viraCard.value);
            if (viraIdx === -1) return false;
            const manilhaIdx = (viraIdx + 1) % SEQUENCE.length;
            return this.value === SEQUENCE[manilhaIdx];
        }

        getStrength(viraCard) {
            if (this.covered) return 0;
            if (this.isManilha(viraCard)) {
                return MANILHA_SUIT_STRENGTH[this.suit] || 100;
            }
            return BASE_STRENGTH[this.value] || 0;
        }

        getShortName() {
            return `${this.value}${this.getSuitSymbol()}`;
        }
    }

    class Deck {
        constructor() {
            this.cards = [];
            this.reset();
        }

        reset() {
            this.cards = [];
            const suits = [SUITS.PAUS, SUITS.COPAS, SUITS.ESPADAS, SUITS.OUROS];
            for (const value of SEQUENCE) {
                for (const suit of suits) {
                    this.cards.push(new Card(value, suit));
                }
            }
        }

        shuffle() {
            for (let i = this.cards.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
            }
            return this;
        }

        draw(count = 1) {
            const drawn = [];
            for (let i = 0; i < count; i++) {
                if (this.cards.length > 0) drawn.push(this.cards.pop());
            }
            return drawn;
        }

        drawVira() {
            return this.cards.pop();
        }
    }

    /* ========================================================
       2. REGRAS DO TRUCO PAULISTA (rules.js)
       ======================================================== */
    const TRUCO_VALUES = {
        NORMAL: 1,
        TRUCO: 3,
        SEIS: 6,
        NOVE: 9,
        DOZE: 12
    };

    const NEXT_RAISE = {
        [TRUCO_VALUES.NORMAL]: TRUCO_VALUES.TRUCO,
        [TRUCO_VALUES.TRUCO]: TRUCO_VALUES.SEIS,
        [TRUCO_VALUES.SEIS]: TRUCO_VALUES.NOVE,
        [TRUCO_VALUES.NOVE]: TRUCO_VALUES.DOZE,
        [TRUCO_VALUES.DOZE]: null
    };

    const RUN_VALUES = {
        [TRUCO_VALUES.TRUCO]: 1,
        [TRUCO_VALUES.SEIS]: 3,
        [TRUCO_VALUES.NOVE]: 6,
        [TRUCO_VALUES.DOZE]: 9
    };

    class TrucoRules {
        static getManilhaValue(vira) {
            if (!vira) return null;
            const idx = SEQUENCE.indexOf(vira.value);
            if (idx === -1) return null;
            return SEQUENCE[(idx + 1) % SEQUENCE.length];
        }

        static getRoundWinner(playedCards, vira) {
            if (!playedCards || playedCards.length === 0) {
                return { winnerPlayer: null, winnerTeam: null, isTie: false, highestStrength: 0 };
            }

            let maxStrength = -1;
            let winners = [];

            for (const play of playedCards) {
                const str = play.card.getStrength(vira);
                if (str > maxStrength) {
                    maxStrength = str;
                    winners = [play];
                } else if (str === maxStrength) {
                    winners.push(play);
                }
            }

            if (winners.length > 1) {
                const team0Winners = winners.filter(w => w.player % 2 === 0);
                const team1Winners = winners.filter(w => w.player % 2 === 1);

                if (team0Winners.length > 0 && team1Winners.length > 0) {
                    return { winnerPlayer: null, winnerTeam: null, isTie: true, highestStrength: maxStrength };
                } else {
                    const winningPlay = winners[0];
                    return {
                        winnerPlayer: winningPlay.player,
                        winnerTeam: winningPlay.player % 2,
                        isTie: false,
                        highestStrength: maxStrength
                    };
                }
            }

            const best = winners[0];
            return {
                winnerPlayer: best.player,
                winnerTeam: best.player % 2,
                isTie: false,
                highestStrength: maxStrength
            };
        }

        static getHandWinner(roundResults, handStarterPlayer = 0) {
            const starterTeam = handStarterPlayer % 2;
            const numRounds = roundResults.length;

            if (numRounds === 0) return { decided: false, winningTeam: null };

            const r1 = roundResults[0];
            const r2 = numRounds >= 2 ? roundResults[1] : null;
            const r3 = numRounds >= 3 ? roundResults[2] : null;

            if (numRounds === 1) return { decided: false, winningTeam: null };

            if (numRounds === 2) {
                if (!r1.isTie && !r2.isTie && r1.winnerTeam === r2.winnerTeam) {
                    return { decided: true, winningTeam: r1.winnerTeam };
                }
                if (!r1.isTie && r2.isTie) {
                    return { decided: true, winningTeam: r1.winnerTeam };
                }
                if (r1.isTie && !r2.isTie) {
                    return { decided: true, winningTeam: r2.winnerTeam };
                }
                return { decided: false, winningTeam: null };
            }

            if (numRounds === 3) {
                if (!r3.isTie) {
                    return { decided: true, winningTeam: r3.winnerTeam };
                }
                if (r1.isTie && r2.isTie) {
                    return { decided: true, winningTeam: starterTeam };
                }
                if (!r1.isTie) {
                    return { decided: true, winningTeam: r1.winnerTeam };
                }
                if (r1.isTie && !r2.isTie) {
                    return { decided: true, winningTeam: r2.winnerTeam };
                }
            }

            return { decided: false, winningTeam: null };
        }

        static isGameOver(score0, score1) {
            return score0 >= 12 || score1 >= 12;
        }

        static isMaoDeOnze(score0, score1) {
            if (score0 === 11 && score1 === 11) return { maoDeOnze: false, maoDeFerro: true, team: null };
            if (score0 === 11) return { maoDeOnze: true, maoDeFerro: false, team: 0 };
            if (score1 === 11) return { maoDeOnze: true, maoDeFerro: false, team: 1 };
            return { maoDeOnze: false, maoDeFerro: false, team: null };
        }

        static canPlayCovered(roundNumber) {
            return roundNumber >= 1;
        }
    }

    class GameState {
        constructor() {
            this.deck = new Deck();
            this.scores = [0, 0];
            this.dealer = 0;
            this.handStarter = 1;
            this.currentTurn = 1;

            this.vira = null;
            this.manilhaValue = null;

            this.hands = [[], [], [], []];
            this.handValue = TRUCO_VALUES.NORMAL;
            this.trucoCaller = null;
            this.trucoChallengedTeam = null;

            this.rounds = [];
            this.currentRoundPlays = [];
            this.roundNumber = 0;
            this.allCardsPlayedInHand = [];

            this.isMaoDeOnzeActive = false;
            this.isMaoDeFerroActive = false;
            this.maoDeOnzeTeam = null;
            this.phase = 'idle';
            this.winner = null;
        }

        startNewGame() {
            this.scores = [0, 0];
            this.dealer = 3; // Começa dando a mão para o Jogador 0 (Você) no primeiro jogo
            this.winner = null;
            this.startNewHand();
        }

        startNewHand() {
            this.dealer = (this.dealer + 1) % 4;
            this.handStarter = (this.dealer + 1) % 4;
            this.currentTurn = this.handStarter;

            this.handValue = TRUCO_VALUES.NORMAL;
            this.trucoCaller = null;
            this.trucoChallengedTeam = null;
            this.rounds = [];
            this.currentRoundPlays = [];
            this.roundNumber = 0;
            this.allCardsPlayedInHand = [];

            this.deck.reset();
            this.deck.shuffle();

            this.hands = [[], [], [], []];
            for (let p = 0; p < 4; p++) {
                this.hands[p] = this.deck.draw(3);
            }

            this.vira = this.deck.drawVira();
            this.manilhaValue = TrucoRules.getManilhaValue(this.vira);

            const status = TrucoRules.isMaoDeOnze(this.scores[0], this.scores[1]);
            this.isMaoDeOnzeActive = status.maoDeOnze;
            this.isMaoDeFerroActive = status.maoDeFerro;
            this.maoDeOnzeTeam = status.team;

            if (this.isMaoDeFerroActive) {
                this.handValue = TRUCO_VALUES.TRUCO;
                for (let p = 0; p < 4; p++) {
                    for (const card of this.hands[p]) card.covered = true;
                }
                this.phase = 'playing';
            } else if (this.isMaoDeOnzeActive) {
                this.handValue = TRUCO_VALUES.TRUCO;
                this.phase = 'mao_de_onze';
            } else {
                this.phase = 'playing';
            }
        }

        resolveMaoDeOnze(accept) {
            if (!this.isMaoDeOnzeActive) return;
            if (accept) {
                this.phase = 'playing';
            } else {
                const opponentTeam = 1 - this.maoDeOnzeTeam;
                this.scores[opponentTeam] += 1;
                this.phase = 'hand_over';
                if (TrucoRules.isGameOver(this.scores[0], this.scores[1])) {
                    this.phase = 'game_over';
                    this.winner = this.scores[0] >= 12 ? 0 : 1;
                }
            }
        }

        playCard(playerIndex, cardIndex, covered = false) {
            if (this.phase !== 'playing') return { success: false, reason: 'Fase incompatível' };
            if (playerIndex !== this.currentTurn) return { success: false, reason: 'Não é o turno deste jogador' };

            const hand = this.hands[playerIndex];
            if (cardIndex < 0 || cardIndex >= hand.length) return { success: false, reason: 'Carta inválida' };

            const isCovered = covered && TrucoRules.canPlayCovered(this.roundNumber);
            const card = hand.splice(cardIndex, 1)[0];
            card.covered = isCovered;

            const play = { player: playerIndex, card, covered: isCovered };
            this.currentRoundPlays.push(play);
            this.allCardsPlayedInHand.push(play);

            if (this.currentRoundPlays.length < 4) {
                this.currentTurn = (this.currentTurn + 1) % 4;
                return { success: true, roundEnded: false, handEnded: false, play };
            } else {
                const roundResult = this.resolveCurrentRound();
                const handResult = this.checkHandResolution();
                return {
                    success: true,
                    roundEnded: true,
                    roundResult,
                    handEnded: handResult.decided,
                    handResult,
                    play
                };
            }
        }

        resolveCurrentRound() {
            const result = TrucoRules.getRoundWinner(this.currentRoundPlays, this.vira);
            this.rounds.push(result);

            if (!result.isTie && result.winnerPlayer !== null) {
                this.currentTurn = result.winnerPlayer;
            } else {
                const firstPlay = this.currentRoundPlays[0];
                this.currentTurn = firstPlay ? firstPlay.player : this.handStarter;
            }

            this.currentRoundPlays = [];
            this.roundNumber++;
            return result;
        }

        checkHandResolution() {
            const handResult = TrucoRules.getHandWinner(this.rounds, this.handStarter);
            if (handResult.decided) {
                this.scores[handResult.winningTeam] += this.handValue;
                this.phase = 'hand_over';

                if (TrucoRules.isGameOver(this.scores[0], this.scores[1])) {
                    this.phase = 'game_over';
                    this.winner = this.scores[0] >= 12 ? 0 : 1;
                }
            }
            return handResult;
        }

        callTruco(playerIndex) {
            if (this.phase !== 'playing') return { success: false, reason: 'Não é possível pedir truco agora' };
            if (this.isMaoDeOnzeActive || this.isMaoDeFerroActive) {
                return { success: false, reason: 'Proibido pedir truco na Mão de Onze ou de Ferro' };
            }

            const callerTeam = playerIndex % 2;
            if (this.trucoCaller !== null && this.trucoCaller % 2 === callerTeam) {
                return { success: false, reason: 'Sua dupla já fez o último aumento' };
            }

            const nextVal = NEXT_RAISE[this.handValue];
            if (!nextVal) return { success: false, reason: 'Valor máximo (12) já atingido' };

            this.trucoCaller = playerIndex;
            this.trucoChallengedTeam = 1 - callerTeam;
            this.phase = 'truco_pending';

            return {
                success: true,
                caller: playerIndex,
                challengedTeam: this.trucoChallengedTeam,
                proposedValue: nextVal,
                currentValue: this.handValue
            };
        }

        respondTruco(responderPlayer, action) {
            if (this.phase !== 'truco_pending') return { success: false, reason: 'Nenhum truco pendente' };

            const responderTeam = responderPlayer % 2;
            if (responderTeam !== this.trucoChallengedTeam) {
                return { success: false, reason: 'Apenas a dupla desafiada pode responder' };
            }

            if (action === 'accept') {
                this.handValue = NEXT_RAISE[this.handValue];
                this.phase = 'playing';
                return { success: true, action: 'accept', newHandValue: this.handValue };
            } else if (action === 'run') {
                const winningTeam = 1 - responderTeam;
                const awardedPoints = RUN_VALUES[NEXT_RAISE[this.handValue]] || 1;

                this.scores[winningTeam] += awardedPoints;
                this.phase = 'hand_over';

                let gameOver = false;
                if (TrucoRules.isGameOver(this.scores[0], this.scores[1])) {
                    this.phase = 'game_over';
                    this.winner = this.scores[0] >= 12 ? 0 : 1;
                    gameOver = true;
                }

                return {
                    success: true,
                    action: 'run',
                    winningTeam,
                    awardedPoints,
                    gameOver,
                    winner: this.winner
                };
            } else if (action === 'raise') {
                const nextAfterCurrent = NEXT_RAISE[this.handValue];
                const nextAfterRaise = NEXT_RAISE[nextAfterCurrent];

                if (!nextAfterRaise) return { success: false, reason: 'Limite 12 atingido' };

                this.handValue = nextAfterCurrent;
                this.trucoCaller = responderPlayer;
                this.trucoChallengedTeam = 1 - responderTeam;

                return {
                    success: true,
                    action: 'raise',
                    caller: responderPlayer,
                    challengedTeam: this.trucoChallengedTeam,
                    proposedValue: nextAfterRaise
                };
            }

            return { success: false, reason: 'Ação inválida' };
        }
    }

    /* ========================================================
       3. INTELIGÊNCIA ARTIFICIAL (ai.js)
       ======================================================== */
    const BRAZILIAN_VOICES = {
        TRUCO: ['TRUUUCO LADRÃO!', 'TRUCO NA CARA!', 'Cai pra dentro! TRUCO!', 'Bate na mesa! TRUCO!'],
        SEIS: ['MANDA SEIS ENTÃO!', 'AQUI É SEIS, RAPAZ!', 'QUERO SEIS!'],
        NOVE: ['ENTÃO TOMA NOVE!', 'MANDA NOVE PRA ACABAR!'],
        DOZE: ['DOZE! DOZE NELES!', 'AQUI É DOZE OU NADA!'],
        ACCEPT: ['Vem que tem!', 'Cai pra dentro!', 'Desce macio!', 'Tô esperando!'],
        RUN: ['Hoje não...', 'Essa eu passo.', 'Melhor correr que perder.'],
        CELEBRATION: ['ESSA MESA É NOSSA!', 'Respeita o pai!', 'Mais fácil que doce de criança!']
    };

    class AIPlayer {
        constructor(playerIndex, difficulty = 'intermediario', personality = 'equilibrado', name = 'Bot') {
            this.playerIndex = playerIndex;
            this.team = playerIndex % 2;
            this.partnerIndex = (playerIndex + 2) % 4;
            this.difficulty = difficulty;
            this.personality = personality;
            this.name = name;
        }

        getSpeech(category) {
            const list = BRAZILIAN_VOICES[category] || BRAZILIAN_VOICES.TRUCO;
            return list[Math.floor(Math.random() * list.length)];
        }

        getThinkingDelay() {
            return 900 + Math.random() * 600;
        }

        evaluateHand(hand, vira) {
            if (!hand || hand.length === 0) return 0;
            let score = 0;
            for (const card of hand) {
                const str = card.getStrength(vira);
                if (str >= 100) score += (str - 99) * 25;
                else score += str * 2.5;
            }
            return Math.min(100, Math.round(score));
        }

        shouldCallTruco(gameState) {
            if (gameState.isMaoDeOnzeActive || gameState.isMaoDeFerroActive) return false;
            if (!NEXT_RAISE[gameState.handValue]) return false;

            // Se a nossa dupla já fez o último aumento, NUNCA pode pedir de novo
            if (gameState.trucoCaller !== null && (gameState.trucoCaller % 2 === this.team)) {
                return false;
            }

            const score = this.evaluateHand(gameState.hands[this.playerIndex], gameState.vira);
            // Só pede truco se mão for realmente boa ou blefe moderado
            const isBluffing = Math.random() < 0.15;
            return score >= 60 || (isBluffing && gameState.roundNumber === 0);
        }

        shouldRespondTruco(gameState) {
            const score = this.evaluateHand(gameState.hands[this.playerIndex], gameState.vira);
            if (score >= 85 && NEXT_RAISE[NEXT_RAISE[gameState.handValue]] && Math.random() < 0.35) {
                return { action: 'raise', speech: this.getSpeech('SEIS') };
            }
            if (score >= 38) {
                return { action: 'accept', speech: this.getSpeech('ACCEPT') };
            }
            return { action: 'run', speech: this.getSpeech('RUN') };
        }

        decideMaoDeOnze(gameState) {
            const score = this.evaluateHand(gameState.hands[this.playerIndex], gameState.vira);
            return score >= 38
                ? { accept: true, speech: 'Vamos pro jogo! Essa a gente não corre!' }
                : { accept: false, speech: 'Mão muito ruim, melhor entregar um ponto.' };
        }

        chooseCard(gameState) {
            const hand = gameState.hands[this.playerIndex];
            const vira = gameState.vira;
            if (!hand || hand.length === 0) return { cardIndex: 0, covered: false };
            if (hand.length === 1) return { cardIndex: 0, covered: false };

            const indexed = hand.map((c, i) => ({ index: i, card: c, str: c.getStrength(vira) }))
                                .sort((a, b) => a.str - b.str);

            const currentPlays = gameState.currentRoundPlays;
            if (currentPlays.length === 0) {
                // Primeiro da rodada: joga a maior carta
                return { cardIndex: indexed[indexed.length - 1].index, covered: false };
            }

            let highest = -1;
            let highestPlayer = -1;
            for (const p of currentPlays) {
                const s = p.card.getStrength(vira);
                if (s > highest) { highest = s; highestPlayer = p.player; }
            }

            const partnerWinning = (highestPlayer !== -1 && (highestPlayer % 2 === this.team));
            if (partnerWinning && currentPlays.length === 3) {
                return { cardIndex: indexed[0].index, covered: false };
            }

            // Busca menor carta que ganhe da mesa
            const winners = indexed.filter(c => c.str > highest);
            if (winners.length > 0) {
                return { cardIndex: winners[0].index, covered: false };
            } else {
                return { cardIndex: indexed[0].index, covered: false };
            }
        }
    }

    /* ========================================================
       4. ÁUDIO PROCEDURAL (audio.js)
       ======================================================== */
    class AudioSystem {
        constructor() {
            this.ctx = null;
            this.initialized = false;
        }

        init() {
            if (this.initialized) return;
            try {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (AC) {
                    this.ctx = new AC();
                    this.initialized = true;
                    if (this.ctx.state === 'suspended') this.ctx.resume();
                }
            } catch (e) {
                console.warn('Web Audio indisponível:', e);
            }
        }

        ensure() {
            if (!this.initialized) this.init();
            else if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
        }

        playCardSlap() {
            this.ensure();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.exponentialRampToValueAtTime(45, now + 0.1);

            gain.gain.setValueAtTime(0.7, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.1);
        }

        playShuffle() {
            this.ensure();
            if (!this.ctx) return;
            for (let i = 0; i < 4; i++) {
                setTimeout(() => this.playCardSlap(), i * 60);
            }
        }

        playTrucoBoom() {
            this.ensure();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(130, now);
            osc.frequency.exponentialRampToValueAtTime(30, now + 0.7);

            gain.gain.setValueAtTime(0.9, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.7);
        }

        playVictoryFanfare() {
            this.ensure();
            if (!this.ctx) return;
            [261.63, 329.63, 392.00, 523.25].forEach((freq, idx) => {
                const now = this.ctx.currentTime + idx * 0.14;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(0.4, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.45);
            });
        }

        playDefeatSound() {
            this.ensure();
            if (!this.ctx) return;
            [392.00, 369.99, 349.23, 311.13].forEach((freq, idx) => {
                const now = this.ctx.currentTime + idx * 0.2;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.4);
            });
        }

        speak(text) {
            if ('speechSynthesis' in window) {
                try {
                    window.speechSynthesis.cancel();
                    const u = new SpeechSynthesisUtterance(text);
                    u.lang = 'pt-BR';
                    u.rate = 1.1;
                    window.speechSynthesis.speak(u);
                } catch (e) {}
            }
        }
    }

    /* ========================================================
       5. PERSONAGENS 3D (characters.js)
       ======================================================== */
    const CHARACTERS = [
        { id: 'ze_malandro', name: 'Zé Malandro', skinColor: 0x8d5524, shirtColor: 0xb71c1c, hatType: 'boina', hatColor: 0x212121 },
        { id: 'dona_maria', name: 'Dona Maria', skinColor: 0xe0ac69, shirtColor: 0x2e7d32, hatType: 'lenco', hatColor: 0xf5f5f5 },
        { id: 'pedrinho', name: 'Pedrinho', skinColor: 0xf1c27d, shirtColor: 0x1565c0, hatType: 'bone', hatColor: 0xffb300 },
        { id: 'compadre_joao', name: 'Compadre João', skinColor: 0xffdbac, shirtColor: 0xef6c00, hatType: 'feltro', hatColor: 0x3e2723 }
    ];

    class CharacterBuilder {
        static createCharacterMesh(charData) {
            if (!THREE) return { position: { set: () => {} }, rotation: {}, userData: {} };

            const root = new THREE.Group();
            const skinMat = new THREE.MeshStandardMaterial({ color: charData.skinColor, roughness: 0.6 });
            const shirtMat = new THREE.MeshStandardMaterial({ color: charData.shirtColor, roughness: 0.7 });

            // Torso
            const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.48, 16), shirtMat);
            torso.position.y = 0.58;
            torso.castShadow = true;
            root.add(torso);

            // Cabeça
            const headGroup = new THREE.Group();
            headGroup.position.y = 0.98;
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), skinMat);
            head.scale.set(1, 1.15, 1.05);
            head.castShadow = true;
            headGroup.add(head);

            // Chapéu
            const hatMat = new THREE.MeshStandardMaterial({ color: charData.hatColor || 0x212121 });
            const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 16), hatMat);
            hat.position.y = 0.12;
            headGroup.add(hat);
            root.add(headGroup);

            // Braço direito (braço de bater e jogar)
            const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8), shirtMat);
            armR.position.set(0.24, 0.62, 0.12);
            armR.rotation.x = -1.1;
            armR.rotation.z = -0.3;
            root.add(armR);

            // Braço esquerdo
            const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8), shirtMat);
            armL.position.set(-0.24, 0.62, 0.12);
            armL.rotation.x = -1.1;
            armL.rotation.z = 0.3;
            root.add(armL);

            // Banco de madeira
            const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 12), new THREE.MeshStandardMaterial({ color: 0x3e2723 }));
            stool.position.y = 0.02;
            root.add(stool);

            root.userData = { head: headGroup, armR, torso };
            return root;
        }
    }

    /* ========================================================
       6. ANIMAÇÕES (animations.js)
       ======================================================== */
    class AnimationSystem {
        constructor(scene) {
            this.scene = scene;
            this.activeTweens = [];
            this.particles = [];
            this.time = 0;
        }

        tween({ from, to, duration = 0.5, delay = 0, onUpdate, onComplete }) {
            this.activeTweens.push({ from, to, duration, delay, elapsed: 0, onUpdate, onComplete });
        }

        animateCardPlay(cardMesh, targetPos, targetRotY = 0, onComplete = null) {
            if (!cardMesh) return;
            const startPos = cardMesh.position.clone();
            const startRot = cardMesh.rotation.clone();

            this.tween({
                from: 0, to: 1, duration: 0.35,
                onUpdate: (t) => {
                    cardMesh.position.lerpVectors(startPos, targetPos, t);
                    // Arco suave na altura Y
                    cardMesh.position.y += Math.sin(t * Math.PI) * 0.12;

                    // Deita a carta PERFEITAMENTE PLANA na mesa para visualização nítida
                    cardMesh.rotation.x = (1 - t) * startRot.x;
                    cardMesh.rotation.z = (1 - t) * startRot.z;
                    cardMesh.rotation.y = THREE ? THREE.MathUtils.lerp(startRot.y, targetRotY, t) : 0;
                },
                onComplete: () => {
                    cardMesh.position.copy(targetPos);
                    cardMesh.rotation.set(0, targetRotY, 0); // Flat na mesa!
                    if (onComplete) onComplete();
                }
            });
        }

        animateCardDeal(cardMesh, fromPos, targetPos, targetRot, delay = 0, onComplete = null) {
            if (!cardMesh) return;
            cardMesh.position.copy(fromPos);
            this.tween({
                from: 0, to: 1, duration: 0.28, delay,
                onUpdate: (t) => {
                    cardMesh.position.lerpVectors(fromPos, targetPos, t);
                    if (targetRot) cardMesh.rotation.set(targetRot.x, targetRot.y, targetRot.z);
                },
                onComplete
            });
        }

        animateCharacterSlapTable(charMesh) {
            if (!charMesh || !charMesh.userData || !charMesh.userData.armR) return;
            const arm = charMesh.userData.armR;
            this.tween({
                from: 0, to: 1, duration: 0.15,
                onUpdate: (t) => { arm.rotation.x = -1.1 + Math.sin(t * Math.PI) * 0.8; }
            });
        }

        animateCharacterCelebrate(charMesh) {
            if (charMesh && charMesh.userData && charMesh.userData.head) {
                this.tween({
                    from: 0, to: 1, duration: 0.3,
                    onUpdate: (t) => { charMesh.userData.head.rotation.x = -Math.sin(t * Math.PI) * 0.3; }
                });
            }
        }

        createConfetti() {
            if (!THREE || !this.scene) return;
            const colors = [0xffd700, 0x00c853, 0x2979ff, 0xff1744];
            for (let i = 0; i < 35; i++) {
                const p = new THREE.Mesh(
                    new THREE.PlaneGeometry(0.04, 0.04),
                    new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide })
                );
                p.position.set(0, 1.2, 0);
                this.scene.add(p);
                this.particles.push({
                    mesh: p,
                    vel: new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 2 + 1, (Math.random() - 0.5) * 2),
                    life: 1.0
                });
            }
        }

        update(dt) {
            this.time += dt;
            for (let i = this.activeTweens.length - 1; i >= 0; i--) {
                const tw = this.activeTweens[i];
                if (tw.delay > 0) { tw.delay -= dt; continue; }
                tw.elapsed += dt;
                const p = Math.min(1, tw.elapsed / tw.duration);
                const val = tw.from + (tw.to - tw.from) * p;
                if (tw.onUpdate) tw.onUpdate(val, p);
                if (p >= 1) {
                    if (tw.onComplete) tw.onComplete();
                    this.activeTweens.splice(i, 1);
                }
            }

            for (let i = this.particles.length - 1; i >= 0; i--) {
                const pt = this.particles[i];
                pt.life -= dt * 0.8;
                if (pt.life <= 0) {
                    this.scene.remove(pt.mesh);
                    this.particles.splice(i, 1);
                } else {
                    pt.vel.y -= 3.5 * dt;
                    pt.mesh.position.addScaledVector(pt.vel, dt);
                }
            }
        }
    }

    /* ========================================================
       7. CARREIRA E ESTATÍSTICAS (career.js)
       ======================================================== */
    const CHAPTERS = [
        { id: 'boteco_seu_ze', title: 'Capítulo 1: Boteco do Seu Zé', opponents: ['ze_malandro', 'compadre_joao', 'pedrinho'] },
        { id: 'churrasco_domingo', title: 'Capítulo 2: Churrasco de Domingo', opponents: ['dona_maria', 'pedrinho', 'rafa_samba'] },
        { id: 'fazenda_interior', title: 'Capítulo 3: Fazenda do Interior', opponents: ['seu_antonio', 'bia_silva', 'compadre_joao'] },
        { id: 'praca_central', title: 'Capítulo 4: Torneio da Praça Central', opponents: ['bia_silva', 'rafa_samba', 'ze_malandro'] },
        { id: 'arena_campeoes', title: 'Capítulo 5: Arena dos Campeões', opponents: ['mestre_zeca', 'seu_antonio', 'bia_silva'] }
    ];

    class CareerManager {
        recordMatchResult(won) {
            try {
                let stats = JSON.parse(localStorage.getItem('truco_stats') || '{"wins":0,"matches":0}');
                stats.matches++;
                if (won) stats.wins++;
                localStorage.setItem('truco_stats', JSON.stringify(stats));
            } catch (e) {}
        }
    }

    /* ========================================================
       8. INTERFACE E HUD (ui.js)
       ======================================================== */
    class UISystem {
        constructor() {
            this.callbacks = {};
            this.initDOM();
        }

        initDOM() {
            this.score0 = document.getElementById('hud-score-nos');
            this.score1 = document.getElementById('hud-score-eles');
            this.handValue = document.getElementById('hud-hand-value');
            this.turnInd = document.getElementById('hud-turn-indicator');
            this.viraContainer = document.getElementById('hud-vira-card');
            this.manilhaInfo = document.getElementById('hud-manilha-info');
            this.handCards = document.getElementById('hud-hand-cards');
            this.btnTruco = document.getElementById('btn-truco');
            this.roundMarkers = document.getElementById('hud-round-markers');

            this.trucoOverlay = document.getElementById('truco-call-overlay');
            this.trucoText = document.getElementById('truco-call-text');
            this.trucoCaller = document.getElementById('truco-caller-name');
            this.trucoBtns = document.getElementById('truco-action-buttons');
            this.speechBubble = document.getElementById('speech-bubble');
            this.maoDeOnzeModal = document.getElementById('mao-de-onze-modal');
            this.maoDeOnzeDesc = document.getElementById('mao-de-onze-desc');
            this.resultOverlay = document.getElementById('result-overlay');

            this.bindEvents();
        }

        bindEvents() {
            document.getElementById('btn-menu-jogar')?.addEventListener('click', () => this.callbacks.onStartQuickGame?.());
            document.getElementById('btn-menu-carreira')?.addEventListener('click', () => this.showModal('modal-career'));
            document.getElementById('btn-menu-tutorial')?.addEventListener('click', () => this.showModal('modal-tutorial'));
            document.getElementById('btn-menu-stats')?.addEventListener('click', () => this.showModal('modal-stats'));
            document.getElementById('btn-menu-custom')?.addEventListener('click', () => this.showModal('modal-customization'));
            document.getElementById('btn-menu-settings')?.addEventListener('click', () => this.showModal('modal-settings'));
            document.getElementById('btn-menu-credits')?.addEventListener('click', () => this.showModal('modal-credits'));

            document.querySelectorAll('.btn-close-modal').forEach(b => {
                b.addEventListener('click', () => this.hideModals());
            });

            document.querySelectorAll('.career-card').forEach(card => {
                card.addEventListener('click', () => {
                    const idx = parseInt(card.getAttribute('data-chapter') || '0', 10);
                    this.hideModals();
                    this.callbacks.onStartCareerGame?.(idx);
                });
            });

            this.btnTruco?.addEventListener('click', () => this.callbacks.onCallTruco?.());

            document.getElementById('btn-pause')?.addEventListener('click', () => this.showModal('modal-pause'));
            document.getElementById('btn-resume')?.addEventListener('click', () => this.hideModals());
            document.getElementById('btn-quit-to-menu')?.addEventListener('click', () => {
                this.hideModals();
                this.showScreen('menu');
            });

            document.getElementById('btn-truco-accept')?.addEventListener('click', () => {
                this.hideTrucoOverlay();
                this.callbacks.onRespondTruco?.('accept');
            });
            document.getElementById('btn-truco-run')?.addEventListener('click', () => {
                this.hideTrucoOverlay();
                this.callbacks.onRespondTruco?.('run');
            });
            document.getElementById('btn-truco-raise')?.addEventListener('click', () => {
                this.hideTrucoOverlay();
                this.callbacks.onRespondTruco?.('raise');
            });

            document.getElementById('btn-onze-accept')?.addEventListener('click', () => {
                this.hideMaoDeOnze();
                this.callbacks.onRespondMaoDeOnze?.(true);
            });
            document.getElementById('btn-onze-run')?.addEventListener('click', () => {
                this.hideMaoDeOnze();
                this.callbacks.onRespondMaoDeOnze?.(false);
            });

            document.getElementById('btn-play-again')?.addEventListener('click', () => {
                this.resultOverlay?.classList.add('hidden');
                this.callbacks.onRestart?.();
            });
        }

        showScreen(name) {
            document.getElementById('screen-loading')?.classList.add('hidden');
            const menu = document.getElementById('screen-menu');
            const game = document.getElementById('screen-game');
            if (name === 'menu') {
                menu?.classList.remove('hidden');
                game?.classList.add('hidden');
            } else {
                menu?.classList.add('hidden');
                game?.classList.remove('hidden');
            }
        }

        showModal(id) {
            this.hideModals();
            document.getElementById(id)?.classList.remove('hidden');
        }

        hideModals() {
            document.querySelectorAll('.modal-backdrop').forEach(m => {
                if (m.id !== 'truco-call-overlay') m.classList.add('hidden');
            });
        }

        updateLoadingProgress(percent, text) {
            const bar = document.getElementById('loading-bar-fill');
            const txt = document.getElementById('loading-status-text');
            if (bar) bar.style.width = `${percent}%`;
            if (txt && text) txt.textContent = text;
        }

        updateScores(s0, s1) {
            if (this.score0) this.score0.textContent = s0;
            if (this.score1) this.score1.textContent = s1;
        }

        updateHandValue(val) {
            if (this.handValue) this.handValue.textContent = `VALE ${val} PONTO${val > 1 ? 'S' : ''}`;
            if (this.btnTruco) {
                const next = NEXT_RAISE[val];
                this.btnTruco.textContent = next ? `PEDIR ${next === 3 ? 'TRUCO' : next === 6 ? 'SEIS' : next === 9 ? 'NOVE' : 'DOZE'}!` : 'VALOR MÁXIMO (12)';
                this.btnTruco.disabled = !next;
            }
        }

        updateTurnIndicator(name, isHuman) {
            if (!this.turnInd) return;
            this.turnInd.innerHTML = isHuman
                ? `<span style="color:#00c853; font-weight:800;">👉 SUA VEZ!</span> Escolha uma carta para jogar`
                : `Vez de <span style="color:#ffd54f; font-weight:800;">${name}</span>...`;
        }

        updateVira(vira, manilhaVal) {
            if (this.viraContainer && vira) {
                this.viraContainer.innerHTML = `
                    <div class="card-mini" style="color: ${vira.getSuitColor()}">
                        <div class="val">${vira.value}</div>
                        <div class="sym">${vira.getSuitSymbol()}</div>
                    </div>
                    <div class="vira-label">VIRA</div>
                `;
            }
            if (this.manilhaInfo) {
                this.manilhaInfo.innerHTML = `Manilha: <strong style="color:#ffd54f;">${manilhaVal}</strong><br><span style="font-size:0.7rem;color:#aaa;">♣ Paus > ♥ Copas > ♠ Espadas > ♦ Ouros</span>`;
            }
        }

        updatePlayerHand(cards, canPlay, canCover, vira) {
            if (!this.handCards) return;
            this.handCards.innerHTML = '';
            cards.forEach((card, idx) => {
                const el = document.createElement('div');
                el.className = 'hud-card-item' + (card.isManilha(vira) ? ' is-manilha' : '');
                el.innerHTML = `
                    <div class="hud-card-inner" style="color:${card.getSuitColor()}">
                        <div class="card-top">
                            <span class="hud-card-val">${card.value}</span>
                            <span class="hud-card-sym">${card.getSuitSymbol()}</span>
                        </div>
                        <div class="card-center-sym">${card.getSuitSymbol()}</div>
                        <div class="card-bottom">
                            <span class="hud-card-val">${card.value}</span>
                            <span class="hud-card-sym">${card.getSuitSymbol()}</span>
                        </div>
                        ${card.isManilha(vira) ? '<div class="manilha-ribbon">MANILHA</div>' : ''}
                    </div>
                `;

                if (canCover) {
                    const btnCov = document.createElement('button');
                    btnCov.className = 'btn-play-covered';
                    btnCov.textContent = '🙈 Coberta';
                    btnCov.onclick = (e) => {
                        e.stopPropagation();
                        if (canPlay) this.callbacks.onPlayCard?.(idx, true);
                    };
                    el.appendChild(btnCov);
                }

                el.onclick = () => {
                    if (canPlay) this.callbacks.onPlayCard?.(idx, false);
                };
                this.handCards.appendChild(el);
            });
        }

        updateRoundMarkers(rounds) {
            if (!this.roundMarkers) return;
            this.roundMarkers.innerHTML = '';
            for (let i = 0; i < 3; i++) {
                const dot = document.createElement('div');
                dot.className = 'round-dot';
                if (rounds[i]) {
                    if (rounds[i].isTie) dot.classList.add('tie');
                    else if (rounds[i].winnerTeam === 0) dot.classList.add('win-nos');
                    else dot.classList.add('win-eles');
                } else dot.classList.add('pending');
                this.roundMarkers.appendChild(dot);
            }
        }

        showTrucoCall(callerName, value, canRespond, nextVal) {
            if (!this.trucoOverlay) return;
            const title = value === 3 ? 'TRUUUUCO!' : value === 6 ? 'SEEEEEIS!' : value === 9 ? 'NOOOOVE!' : 'DOOOOZE!';
            if (this.trucoText) this.trucoText.textContent = title;
            if (this.trucoCaller) this.trucoCaller.textContent = `${callerName} chamou na mesa!`;

            if (this.trucoBtns) {
                if (canRespond) {
                    this.trucoBtns.classList.remove('hidden');
                    const rBtn = document.getElementById('btn-truco-raise');
                    if (rBtn) {
                        rBtn.style.display = nextVal ? 'inline-block' : 'none';
                        if (nextVal) rBtn.textContent = `AUMENTAR (${nextVal})`;
                    }
                } else {
                    this.trucoBtns.classList.add('hidden');
                    setTimeout(() => this.hideTrucoOverlay(), 1500);
                }
            }
            this.trucoOverlay.classList.remove('hidden');
            this.trucoOverlay.classList.add('truco-shake');
        }

        hideTrucoOverlay() {
            if (this.trucoOverlay) {
                this.trucoOverlay.classList.add('hidden');
                this.trucoOverlay.classList.remove('truco-shake');
            }
        }

        showMaoDeOnze(isHuman, partnerCards) {
            if (!this.maoDeOnzeModal) return;
            if (isHuman) {
                let preview = partnerCards.map(c => `<span style="color:${c.getSuitColor()}">${c.value}${c.getSuitSymbol()}</span>`).join(' ');
                if (this.maoDeOnzeDesc) {
                    this.maoDeOnzeDesc.innerHTML = `Sua dupla atingiu <strong>11 pontos</strong>!<br>Cartas do seu parceiro: <strong>${preview}</strong><br>Decida se joga (vale 3) ou corre (cede 1):`;
                }
                this.maoDeOnzeModal.classList.remove('hidden');
            } else {
                this.showToast('Os adversários estão avaliando a Mão de Onze...');
            }
        }

        hideMaoDeOnze() {
            if (this.maoDeOnzeModal) this.maoDeOnzeModal.classList.add('hidden');
        }

        showSpeechBubble(charName, text) {
            if (!this.speechBubble) return;
            this.speechBubble.innerHTML = `<strong>${charName}:</strong> "${text}"`;
            this.speechBubble.classList.remove('hidden');
            clearTimeout(this.speechTimer);
            this.speechTimer = setTimeout(() => this.speechBubble.classList.add('hidden'), 3000);
        }

        showToast(msg) {
            let tc = document.getElementById('toast-container');
            if (!tc) {
                tc = document.createElement('div');
                tc.id = 'toast-container';
                document.body.appendChild(tc);
            }
            const t = document.createElement('div');
            t.className = 'toast';
            t.textContent = msg;
            tc.appendChild(t);
            setTimeout(() => t.remove(), 2500);
        }

        showGameOver(won, s0, s1) {
            if (!this.resultOverlay) return;
            const title = document.getElementById('result-title');
            const sub = document.getElementById('result-subtitle');
            if (title) title.textContent = won ? '🎉 VITÓRIA ESPETACULAR!' : '💀 DERROTA!';
            if (sub) sub.textContent = won ? `Parabéns! Sua dupla venceu por ${s0} a ${s1}!` : `Eles venceram por ${s1} a ${s0}. Tente novamente!`;
            this.resultOverlay.classList.remove('hidden');
        }
    }

    /* ========================================================
       9. CONTROLADOR DA PARTIDA 3D (game.js)
       ======================================================== */
    class GameController {
        constructor(scene, ui, audio, anim, career) {
            this.scene = scene;
            this.ui = ui;
            this.audio = audio;
            this.anim = anim;
            this.career = career;

            this.gameState = new GameState();
            this.cardMeshes = new Map();
            this.characterMeshes = [];

            this.players = [
                { index: 0, isHuman: true, name: 'Você' },
                { index: 1, isHuman: false, name: 'Zé Malandro', ai: new AIPlayer(1, 'intermediario', 'agressivo', 'Zé Malandro') },
                { index: 2, isHuman: false, name: 'Compadre João', ai: new AIPlayer(2, 'intermediario', 'equilibrado', 'Compadre João') },
                { index: 3, isHuman: false, name: 'Dona Maria', ai: new AIPlayer(3, 'avancado', 'conservador', 'Dona Maria') }
            ];

            this.bindEvents();
        }

        configureCareer(chapterIdx) {
            const chap = CHAPTERS[chapterIdx] || CHAPTERS[0];
            const opps = chap.opponents;
            this.players[1].name = opps[0] === 'ze_malandro' ? 'Zé Malandro' : 'Bia da Silva';
            this.players[1].ai = new AIPlayer(1, 'avancado', 'agressivo', this.players[1].name);
            this.players[3].name = opps[1] === 'dona_maria' ? 'Dona Maria' : 'Seu Antônio';
            this.players[3].ai = new AIPlayer(3, 'avancado', 'conservador', this.players[3].name);
        }

        bindEvents() {
            this.ui.callbacks.onPlayCard = (idx, cov) => this.handleHumanPlay(idx, cov);
            this.ui.callbacks.onCallTruco = () => this.handleHumanTruco();
            this.ui.callbacks.onRespondTruco = (act) => this.handleHumanTrucoResp(act);
            this.ui.callbacks.onRespondMaoDeOnze = (acc) => this.handleHumanMaoDeOnze(acc);
            this.ui.callbacks.onRestart = () => this.startNewGame();
        }

        startNewGame() {
            this.gameState.startNewGame();
            this.ui.updateScores(0, 0);
            this.startNewHand();
        }

        startNewHand() {
            this.clear3DCards();
            this.gameState.startNewHand();
            this.audio.playShuffle();

            this.ui.updateVira(this.gameState.vira, this.gameState.manilhaValue);
            this.ui.updateHandValue(this.gameState.handValue);
            this.ui.updateRoundMarkers(this.gameState.rounds);

            this.deal3D(() => {
                this.updateHUDHand();
                if (this.gameState.isMaoDeOnzeActive) {
                    if (this.gameState.maoDeOnzeTeam === 0) {
                        this.ui.showMaoDeOnze(true, this.gameState.hands[2]);
                    } else {
                        this.ui.showMaoDeOnze(false);
                        setTimeout(() => {
                            const dec = this.players[1].ai.decideMaoDeOnze(this.gameState);
                            this.ui.showSpeechBubble(this.players[1].name, dec.speech);
                            this.audio.speak(dec.speech);
                            this.gameState.resolveMaoDeOnze(dec.accept);
                            if (dec.accept) {
                                this.ui.showToast('Adversários jogam a Mão de Onze!');
                                this.processTurn();
                            } else {
                                this.ui.showToast('Adversários correram da Mão de Onze!');
                                this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
                                this.checkHandOrGame();
                            }
                        }, 1200);
                    }
                    return;
                }
                this.processTurn();
            });
        }

        deal3D(onComplete) {
            if (!THREE || !this.scene) {
                if (onComplete) onComplete();
                return;
            }

            // Vira: colocado deitado plano e nítido na mesa (face para cima)
            const viraMesh = this.createCardMesh(this.gameState.vira, true);
            viraMesh.position.set(0.32, 0.792, 0.0);
            viraMesh.rotation.set(0, 0.35, 0); // Flat na mesa!
            this.scene.add(viraMesh);
            this.cardMeshes.set(this.gameState.vira.id, viraMesh);

            const deckPos = new THREE.Vector3(0.32, 0.85, -0.18);
            let done = 0;

            for (let p = 0; p < 4; p++) {
                const hand = this.gameState.hands[p];
                hand.forEach((card, cIdx) => {
                    const mesh = this.createCardMesh(card, p === 0);
                    this.scene.add(mesh);
                    this.cardMeshes.set(card.id, mesh);

                    const target = this.getSeatPos(p, cIdx, hand.length);
                    this.anim.animateCardDeal(mesh, deckPos, target.pos, target.rot, (p * 3 + cIdx) * 0.04, () => {
                        done++;
                        if (done === 12 && onComplete) onComplete();
                    });
                });
            }
        }

        getSeatPos(p, cIdx, total) {
            const offset = (cIdx - (total - 1) / 2) * 0.14;
            // Cartas inclinadas nas mãos dos jogadores
            if (p === 0) return { pos: new THREE.Vector3(offset, 0.86, 0.70), rot: { x: -Math.PI / 4, y: 0, z: -offset * 0.3 } };
            if (p === 1) return { pos: new THREE.Vector3(0.70, 0.86, offset), rot: { x: 0, y: -Math.PI / 2, z: Math.PI / 4 } };
            if (p === 2) return { pos: new THREE.Vector3(-offset, 0.86, -0.70), rot: { x: Math.PI / 4, y: Math.PI, z: offset * 0.3 } };
            return { pos: new THREE.Vector3(-0.70, 0.86, -offset), rot: { x: 0, y: Math.PI / 2, z: Math.PI / 4 } };
        }

        createCardMesh(card, faceUp) {
            if (!THREE) return { position: { set: () => {} }, rotation: { set: () => {} } };

            // Dimensões aumentadas para visibilidade perfeita: 0.22 x 0.003 x 0.30
            const geo = new THREE.BoxGeometry(0.22, 0.003, 0.30);
            const frontTex = this.createCardTexture(card);

            const sideMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
            // Emissive sutil para garantir leitura cristalina sem sombras escuras
            const faceMat = new THREE.MeshStandardMaterial({
                map: frontTex,
                roughness: 0.15,
                emissive: 0xffffff,
                emissiveMap: frontTex,
                emissiveIntensity: 0.35
            });
            const backMat = new THREE.MeshStandardMaterial({ color: 0x0d47a1, roughness: 0.35 });

            const mesh = new THREE.Mesh(geo, [
                sideMat, sideMat,
                faceUp ? faceMat : backMat,
                faceUp ? backMat : faceMat,
                sideMat, sideMat
            ]);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.userData = { card, faceMat, backMat };
            return mesh;
        }

        createCardTexture(card) {
            const canvas = document.createElement('canvas');
            canvas.width = 512;
            canvas.height = 720;
            const ctx = canvas.getContext('2d');

            // Fundo Branco Puro e Brilhante
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 512, 720);

            // Borda Dupla Dourada elegante e grossa
            ctx.strokeStyle = '#d4af37';
            ctx.lineWidth = 16;
            ctx.strokeRect(10, 10, 492, 700);

            ctx.strokeStyle = '#f57f17';
            ctx.lineWidth = 4;
            ctx.strokeRect(26, 26, 460, 668);

            const color = (card.suit === 'copas' || card.suit === 'ouros') ? '#d50000' : '#111111';
            ctx.fillStyle = color;

            // Canto superior esquerdo - Extra Grande e Negrito
            ctx.font = '900 88px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(card.value, 36, 110);
            ctx.font = '76px sans-serif';
            ctx.fillText(card.getSuitSymbol(), 38, 195);

            // Canto inferior direito invertido
            ctx.save();
            ctx.translate(476, 610);
            ctx.rotate(Math.PI);
            ctx.font = '900 88px sans-serif';
            ctx.fillText(card.value, 0, 0);
            ctx.font = '76px sans-serif';
            ctx.fillText(card.getSuitSymbol(), 0, 85);
            ctx.restore();

            // Símbolo central gigante e imponente
            ctx.font = '220px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(card.getSuitSymbol(), 256, 360);

            const tex = new THREE.CanvasTexture(canvas);
            tex.anisotropy = 8;
            return tex;
        }

        clear3DCards() {
            if (!this.scene) return;
            for (const [, mesh] of this.cardMeshes) {
                this.scene.remove(mesh);
            }
            this.cardMeshes.clear();
        }

        updateHUDHand() {
            const myHand = this.gameState.hands[0];
            const canPlay = (this.gameState.currentTurn === 0) && (this.gameState.phase === 'playing');
            const canCover = TrucoRules.canPlayCovered(this.gameState.roundNumber);
            this.ui.updatePlayerHand(myHand, canPlay, canCover, this.gameState.vira);
        }

        processTurn() {
            if (this.gameState.phase !== 'playing') return;
            const curP = this.gameState.currentTurn;
            const isHuman = (curP === 0);
            this.ui.updateTurnIndicator(this.players[curP].name, isHuman);
            this.updateHUDHand();

            if (isHuman) return;

            const bot = this.players[curP].ai;
            setTimeout(() => {
                if (this.gameState.phase !== 'playing' || this.gameState.currentTurn !== curP) return;

                // IA decide se pede truco
                if (bot.shouldCallTruco(this.gameState)) {
                    this.handleAITruco(curP);
                    return;
                }

                // Senão, joga a carta
                const choice = bot.chooseCard(this.gameState);
                this.executePlayCard(curP, choice.cardIndex, choice.covered);
            }, bot.getThinkingDelay());
        }

        executePlayCard(playerIndex, cardIndex, covered) {
            const card = this.gameState.hands[playerIndex][cardIndex];
            if (!card) return;

            const mesh = this.cardMeshes.get(card.id);
            const res = this.gameState.playCard(playerIndex, cardIndex, covered);
            if (!res.success) return;

            // Anima a carta voando para o centro da mesa
            if (mesh) {
                // Ao jogar na mesa, vira a face para cima (ou para baixo se coberta)
                if (mesh.userData && mesh.material) {
                    mesh.material[2] = covered ? mesh.userData.backMat : mesh.userData.faceMat;
                    mesh.material[3] = covered ? mesh.userData.faceMat : mesh.userData.backMat;
                }

                // Alvo na mesa: posições com espaçamento organizado e plano
                const numPlayed = this.gameState.currentRoundPlays.length;
                const spreadAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
                const angle = spreadAngles[playerIndex];
                const radius = 0.22;

                const targetPos = new THREE.Vector3(
                    Math.sin(angle) * radius + (Math.random() - 0.5) * 0.06,
                    0.792 + numPlayed * 0.003, // Claramente acima do feltro (sem z-fighting)
                    Math.cos(angle) * radius + (Math.random() - 0.5) * 0.06
                );

                const targetRotY = (Math.random() - 0.5) * 0.5;

                this.audio.playCardSlap();
                this.anim.animateCardPlay(mesh, targetPos, targetRotY);
            }

            // Atualiza HUD da mão do jogador
            this.updateHUDHand();

            if (res.roundEnded) {
                this.ui.updateRoundMarkers(this.gameState.rounds);
                if (res.roundResult.isTie) {
                    this.ui.showToast('CANGA! Rodada empatada!');
                } else {
                    const winner = this.players[res.roundResult.winnerPlayer];
                    this.ui.showToast(`${winner.name} levou a rodada!`);
                    const cMesh = this.characterMeshes[res.roundResult.winnerPlayer];
                    if (cMesh) this.anim.animateCharacterCelebrate(cMesh);
                }

                setTimeout(() => {
                    if (res.handEnded) {
                        this.handleHandEnd(res.handResult);
                    } else {
                        this.gatherPlayedCards(res.roundResult.winnerPlayer);
                        this.processTurn();
                    }
                }, 1300);
            } else {
                this.processTurn();
            }
        }

        gatherPlayedCards(winnerPlayer) {
            const lastPlays = this.gameState.allCardsPlayedInHand.slice(-4);
            const pilePositions = [
                new THREE.Vector3(0.5, 0.785, 0.5),
                new THREE.Vector3(0.5, 0.785, -0.5),
                new THREE.Vector3(-0.5, 0.785, -0.5),
                new THREE.Vector3(-0.5, 0.785, 0.5)
            ];
            const target = (winnerPlayer !== null && pilePositions[winnerPlayer]) 
                ? pilePositions[winnerPlayer] 
                : new THREE.Vector3(0.55, 0.785, 0);

            lastPlays.forEach(play => {
                const mesh = this.cardMeshes.get(play.card.id);
                if (mesh) {
                    this.anim.tween({
                        from: 0, to: 1, duration: 0.35,
                        onUpdate: (t) => {
                            mesh.position.lerp(target, 0.15);
                            mesh.scale.setScalar(Math.max(0.01, 1 - t * 0.95));
                        },
                        onComplete: () => {
                            this.scene.remove(mesh);
                        }
                    });
                }
            });
        }

        handleHumanPlay(cardIndex, covered) {
            if (this.gameState.currentTurn !== 0 || this.gameState.phase !== 'playing') return;
            this.executePlayCard(0, cardIndex, covered);
        }

        handleHumanTruco() {
            const res = this.gameState.callTruco(0);
            if (!res.success) {
                this.ui.showToast(res.reason);
                return;
            }

            this.audio.playTrucoBoom();
            this.audio.speak('TRUUUUCO!');
            this.ui.showTrucoCall('Você', res.proposedValue, false);

            setTimeout(() => {
                const bot = this.players[1].ai;
                const resp = bot.shouldRespondTruco(this.gameState);
                this.ui.showSpeechBubble(bot.name, resp.speech);
                this.audio.speak(resp.speech);

                setTimeout(() => {
                    const aRes = this.gameState.respondTruco(1, resp.action);
                    if (resp.action === 'accept') {
                        this.ui.showToast(`${bot.name} aceitou! Vale ${aRes.newHandValue}!`);
                        this.ui.updateHandValue(aRes.newHandValue);
                        this.processTurn();
                    } else if (resp.action === 'run') {
                        this.ui.showToast(`${bot.name} correu!`);
                        this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
                        this.checkHandOrGame();
                    } else if (resp.action === 'raise') {
                        this.handleAITruco(1);
                    }
                }, 900);
            }, 1000);
        }

        handleAITruco(callerIdx) {
            const res = this.gameState.callTruco(callerIdx);
            if (!res.success) {
                // Se falhou ao pedir truco, imediatamente joga uma carta para nunca travar
                const bot = this.players[callerIdx].ai;
                const choice = bot.chooseCard(this.gameState);
                this.executePlayCard(callerIdx, choice.cardIndex, choice.covered);
                return;
            }

            const bot = this.players[callerIdx];
            const speech = bot.ai?.getSpeech('TRUCO') || 'TRUCO!';
            this.ui.showSpeechBubble(bot.name, speech);
            this.audio.playTrucoBoom();
            this.audio.speak(speech);

            const charMesh = this.characterMeshes[callerIdx];
            if (charMesh) this.anim.animateCharacterSlapTable(charMesh);

            if (res.challengedTeam === 0) {
                const next = NEXT_RAISE[res.proposedValue];
                this.ui.showTrucoCall(bot.name, res.proposedValue, true, next);
            } else {
                setTimeout(() => {
                    this.gameState.respondTruco(1, 'accept');
                    this.processTurn();
                }, 1200);
            }
        }

        handleHumanTrucoResp(action) {
            const res = this.gameState.respondTruco(0, action);
            if (!res.success) return;

            if (action === 'accept') {
                this.ui.showToast(`Você aceitou! A mão vale ${res.newHandValue}!`);
                this.ui.updateHandValue(res.newHandValue);
                this.processTurn();
            } else if (action === 'run') {
                this.ui.showToast('Você correu do truco.');
                this.audio.playDefeatSound();
                this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
                this.checkHandOrGame();
            } else if (action === 'raise') {
                this.audio.playTrucoBoom();
                this.ui.showToast(`Você retrucou para ${res.proposedValue}!`);
                setTimeout(() => {
                    const bot = this.players[1].ai;
                    const r = bot.shouldRespondTruco(this.gameState);
                    this.gameState.respondTruco(1, r.action);
                    if (r.action === 'accept') {
                        this.ui.updateHandValue(NEXT_RAISE[this.gameState.handValue]);
                        this.processTurn();
                    } else {
                        this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
                        this.checkHandOrGame();
                    }
                }, 1000);
            }
        }

        handleHumanMaoDeOnze(accept) {
            this.gameState.resolveMaoDeOnze(accept);
            if (accept) {
                this.ui.showToast('Mão de Onze aceita! Vale 3 pontos!');
                this.processTurn();
            } else {
                this.ui.showToast('Você correu da Mão de Onze.');
                this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
                this.checkHandOrGame();
            }
        }

        handleHandEnd(handResult) {
            this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
            const won = (handResult.winningTeam === 0);
            if (won) {
                this.audio.playVictoryFanfare();
                this.anim.createConfetti();
                this.ui.showToast(`Ganhamos a mão! +${this.gameState.handValue} pts!`);
            } else {
                this.audio.playDefeatSound();
                this.ui.showToast(`Eles levaram a mão! +${this.gameState.handValue} pts!`);
            }
            this.checkHandOrGame();
        }

        checkHandOrGame() {
            if (this.gameState.phase === 'game_over') {
                const won = (this.gameState.winner === 0);
                this.career.recordMatchResult(won);
                this.ui.showGameOver(won, this.gameState.scores[0], this.gameState.scores[1]);
            } else {
                setTimeout(() => this.startNewHand(), 1800);
            }
        }
    }

    /* ========================================================
       10. MOTOR PRINCIPAL 3D (main.js)
       ======================================================== */
    class TrucoApp {
        constructor() {
            this.container = document.getElementById('canvas-container');
            this.scene = null;
            this.camera = null;
            this.renderer = null;
            this.controls = null;

            this.ui = new UISystem();
            this.audio = new AudioSystem();
            this.career = new CareerManager();

            this.isMenu = true;
            this.menuAngle = 0;
            this.lastTime = performance.now();

            this.init();
        }

        init() {
            this.ui.updateLoadingProgress(30, 'Inicializando motor gráfico 3D...');
            this.setup3D();

            this.ui.updateLoadingProgress(60, 'Montando o boteco e a mesa...');
            this.setupScene();

            this.ui.updateLoadingProgress(85, 'Sentando os jogadores na mesa...');
            this.anim = new AnimationSystem(this.scene);
            this.setupCharacters();

            this.game = new GameController(this.scene, this.ui, this.audio, this.anim, this.career);
            this.game.characterMeshes = this.characterMeshes;

            this.ui.callbacks.onStartQuickGame = () => {
                this.isMenu = false;
                this.setGameCamera();
                this.ui.showScreen('game');
                this.game.startNewGame();
            };

            this.ui.callbacks.onStartCareerGame = (chapterIdx) => {
                this.isMenu = false;
                this.setGameCamera();
                this.ui.showScreen('game');
                this.game.configureCareer(chapterIdx);
                this.game.startNewGame();
            };

            const unlockAudio = () => {
                this.audio.init();
                window.removeEventListener('click', unlockAudio);
                window.removeEventListener('touchstart', unlockAudio);
            };
            window.addEventListener('click', unlockAudio);
            window.addEventListener('touchstart', unlockAudio);

            this.ui.updateLoadingProgress(100, 'Tudo pronto!');
            setTimeout(() => {
                this.ui.showScreen('menu');
            }, 300);

            window.addEventListener('resize', () => this.onResize());
            this.animate();
        }

        setup3D() {
            if (!THREE) return;
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x1a120b);

            this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 40);
            this.camera.position.set(0, 2.2, 2.2);

            this.renderer = new THREE.WebGLRenderer({ antialias: true });
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            this.container.appendChild(this.renderer.domElement);

            if (THREE.OrbitControls) {
                this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
                this.controls.enableDamping = true;
                this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
                this.controls.target.set(0, 0.78, 0);
            }
        }

        // Posiciona a câmera perfeitamente sobre a mesa para visão ampla do jogo
        setGameCamera() {
            if (!this.camera) return;
            this.camera.position.set(0, 1.45, 1.12);
            this.camera.lookAt(0, 0.78, 0);
            if (this.controls) {
                this.controls.target.set(0, 0.78, 0);
                this.controls.update();
            }
        }

        setupScene() {
            if (!THREE || !this.scene) return;

            // Luzes brilhantes com foco na mesa e nas cartas
            this.scene.add(new THREE.AmbientLight(0xffecd2, 1.0));

            const spot = new THREE.SpotLight(0xfff3e0, 3.5);
            spot.position.set(0, 3.2, 0);
            spot.castShadow = true;
            this.scene.add(spot);

            const cardLight = new THREE.PointLight(0xffffff, 1.2, 4);
            cardLight.position.set(0, 1.6, 0.1);
            this.scene.add(cardLight);

            // Chão
            const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ color: 0x2e1c0c }));
            floor.rotation.x = -Math.PI / 2;
            floor.receiveShadow = true;
            this.scene.add(floor);

            // Mesa de Truco
            const table = new THREE.Group();
            const top = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 32), new THREE.MeshStandardMaterial({ color: 0x5c3818, roughness: 0.4 }));
            top.position.y = 0.75;
            top.receiveShadow = true;
            table.add(top);

            const felt = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.005, 32), new THREE.MeshStandardMaterial({ color: 0x1b5e20, roughness: 0.9 }));
            felt.position.y = 0.781;
            felt.receiveShadow = true;
            table.add(felt);

            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.74, 16), new THREE.MeshStandardMaterial({ color: 0x3e2723 }));
            leg.position.y = 0.37;
            table.add(leg);

            this.scene.add(table);
        }

        setupCharacters() {
            this.characterMeshes = [];
            if (!THREE) return;

            const configs = [
                { pos: new THREE.Vector3(0, 0, 1.15), rotY: 0, char: CHARACTERS[2] }, // Você
                { pos: new THREE.Vector3(1.15, 0, 0), rotY: -Math.PI / 2, char: CHARACTERS[0] }, // Zé Malandro (Leste)
                { pos: new THREE.Vector3(0, 0, -1.15), rotY: Math.PI, char: CHARACTERS[3] }, // Compadre João (Norte)
                { pos: new THREE.Vector3(-1.15, 0, 0), rotY: Math.PI / 2, char: CHARACTERS[1] } // Dona Maria (Oeste)
            ];

            configs.forEach(cfg => {
                const mesh = CharacterBuilder.createCharacterMesh(cfg.char);
                mesh.position.copy(cfg.pos);
                mesh.rotation.y = cfg.rotY;
                this.scene.add(mesh);
                this.characterMeshes.push(mesh);
            });
        }

        onResize() {
            if (!this.camera || !this.renderer) return;
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        }

        animate() {
            requestAnimationFrame(() => this.animate());
            const now = performance.now();
            const dt = Math.min((now - this.lastTime) / 1000, 0.1);
            this.lastTime = now;

            if (this.isMenu && this.camera) {
                this.menuAngle += dt * 0.12;
                this.camera.position.x = Math.sin(this.menuAngle) * 2.4;
                this.camera.position.z = Math.cos(this.menuAngle) * 2.4;
                this.camera.position.y = 1.9 + Math.sin(this.menuAngle * 0.5) * 0.15;
                this.camera.lookAt(0, 0.78, 0);
            } else if (this.controls) {
                this.controls.update();
            }

            if (this.anim) this.anim.update(dt);
            if (this.renderer && this.scene && this.camera) {
                this.renderer.render(this.scene, this.camera);
            }
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { window.trucoApp = new TrucoApp(); });
    } else {
        window.trucoApp = new TrucoApp();
    }
})();
