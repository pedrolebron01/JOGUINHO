/**
 * TRUCO BRASIL — REIS DA MESA
 * js/game.js — Controlador Principal da Partida e Integração 3D
 */

import * as THREE from 'three';
import { GameState, TrucoRules, TRUCO_VALUES, NEXT_RAISE } from './rules.js';
import { AIPlayer, AI_DIFFICULTY, AI_PERSONALITY } from './ai.js';
import { CHARACTERS, CharacterBuilder } from './characters.js';
import { Card, SUIT_SYMBOLS, SUIT_COLORS } from './cards.js';

export class GameController {
    /**
     * @param {THREE.Scene} scene 
     * @param {import('./ui.js').UISystem} ui 
     * @param {import('./audio.js').AudioSystem} audio 
     * @param {import('./animations.js').AnimationSystem} anim 
     * @param {import('./career.js').CareerManager} career 
     */
    constructor(scene, ui, audio, anim, career) {
        this.scene = scene;
        this.ui = ui;
        this.audio = audio;
        this.anim = anim;
        this.career = career;

        this.gameState = new GameState();
        this.cardMeshes = new Map(); // key: card.id, value: THREE.Mesh
        this.tablePlayedMeshes = []; // Meshes atualmente na mesa
        this.characterMeshes = [];

        // 4 jogadores: 0 = Humano (Sul), 1 = Bot Leste, 2 = Parceiro Norte, 3 = Bot Oeste
        this.players = [];
        this.setupDefaultPlayers();
        this.bindUIEvents();
    }

    setupDefaultPlayers() {
        this.players = [
            { index: 0, isHuman: true, name: 'Você', character: CHARACTERS[2] }, // Pedrinho / Humano
            { index: 1, isHuman: false, name: 'Zé Malandro', character: CHARACTERS[0], ai: null },
            { index: 2, isHuman: false, name: 'Compadre João', character: CHARACTERS[5], ai: null },
            { index: 3, isHuman: false, name: 'Dona Maria', character: CHARACTERS[1], ai: null }
        ];

        // Instancia a IA para os bots
        this.players[1].ai = new AIPlayer(1, AI_DIFFICULTY.INTERMEDIARIO, AI_PERSONALITY.AGRESSIVO, 'Zé Malandro');
        this.players[2].ai = new AIPlayer(2, AI_DIFFICULTY.INTERMEDIARIO, AI_PERSONALITY.EQUILIBRADO, 'Compadre João');
        this.players[3].ai = new AIPlayer(3, AI_DIFFICULTY.AVANCADO, AI_PERSONALITY.CONSERVADOR, 'Dona Maria');
    }

    configureCareerMatch(chapter) {
        const opps = chapter.opponents;
        const char1 = CHARACTERS.find(c => c.id === opps[0]) || CHARACTERS[0];
        const char2 = CHARACTERS.find(c => c.id === (opps[1] || 'compadre_joao')) || CHARACTERS[5];
        const char3 = CHARACTERS.find(c => c.id === (opps[2] || 'dona_maria')) || CHARACTERS[1];

        this.players[1].name = char1.name;
        this.players[1].character = char1;
        this.players[1].ai = new AIPlayer(1, char1.difficulty, char1.personality, char1.name);

        this.players[2].name = char2.name;
        this.players[2].character = char2;
        this.players[2].ai = new AIPlayer(2, char2.difficulty, char2.personality, char2.name);

        this.players[3].name = char3.name;
        this.players[3].character = char3;
        this.players[3].ai = new AIPlayer(3, char3.difficulty, char3.personality, char3.name);
    }

    bindUIEvents() {
        this.ui.callbacks.onPlayCard = (cardIdx, covered) => {
            this.handleHumanPlayCard(cardIdx, covered);
        };

        this.ui.callbacks.onCallTruco = () => {
            this.handleHumanCallTruco();
        };

        this.ui.callbacks.onRespondTruco = (action) => {
            this.handleHumanRespondTruco(action);
        };

        this.ui.callbacks.onRespondMaoDeOnze = (accept) => {
            this.handleHumanRespondMaoDeOnze(accept);
        };

        this.ui.callbacks.onRestart = () => {
            this.startNewGame();
        };
    }

    /**
     * Inicia uma nova partida
     */
    startNewGame() {
        this.gameState.startNewGame();
        this.ui.updateScores(0, 0);
        this.ui.showToast('Nova partida iniciada! Primeiro a fazer 12 pontos vence.', 'info');
        this.startNewHand();
    }

    /**
     * Inicia uma nova mão
     */
    startNewHand() {
        // Limpa cartas anteriores da mesa 3D
        this.clear3DCards();

        this.gameState.startNewHand();
        this.audio.playShuffle();

        const vira = this.gameState.vira;
        const manilhaVal = this.gameState.manilhaValue;

        this.ui.updateVira(vira, manilhaVal);
        this.ui.updateHandValue(this.gameState.handValue);
        this.ui.updateRoundMarkers(this.gameState.rounds);

        // Cria e distribui cartas 3D
        this.deal3DCards(() => {
            this.updateHUDHand();

            // Verifica Mão de Onze
            if (this.gameState.isMaoDeOnzeActive) {
                if (this.gameState.maoDeOnzeTeam === 0) {
                    // Nós estamos com 11: o humano decide vendo as cartas do parceiro (jogador 2)
                    const partnerCards = this.gameState.hands[2];
                    this.ui.showMaoDeOnze(true, partnerCards);
                } else {
                    // Eles estão com 11: bot decide
                    this.ui.showMaoDeOnze(false);
                    setTimeout(() => {
                        const bot = this.players[1].ai;
                        const decision = bot.decideMaoDeOnze(this.gameState);
                        this.ui.showSpeechBubble(bot.name, decision.speech);
                        this.audio.speak(decision.speech);
                        this.gameState.resolveMaoDeOnze(decision.accept);

                        if (decision.accept) {
                            this.ui.showToast('Os adversários aceitaram jogar a Mão de Onze!', 'warning');
                            this.processTurn();
                        } else {
                            this.ui.showToast('Os adversários correram da Mão de Onze!', 'success');
                            this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
                            this.checkGameOverOrNextHand();
                        }
                    }, 1500);
                }
                return;
            }

            this.processTurn();
        });
    }

    /**
     * Cria e distribui visualmente as cartas 3D na mesa
     */
    deal3DCards(onComplete) {
        // Cria a carta do Vira no centro da mesa
        const viraMesh = this.createCardMesh(this.gameState.vira, true);
        viraMesh.position.set(0.28, 0.785, 0.05);
        viraMesh.rotation.set(-Math.PI / 2, 0, 0.4);
        this.scene.add(viraMesh);
        this.cardMeshes.set(this.gameState.vira.id, viraMesh);

        // Cria e anima as cartas para os 4 jogadores
        const deckOrigin = new THREE.Vector3(0.28, 0.82, -0.15);
        let completedCount = 0;
        const totalCards = 12;

        for (let p = 0; p < 4; p++) {
            const hand = this.gameState.hands[p];
            const isHuman = (p === 0);

            hand.forEach((card, cIdx) => {
                const mesh = this.createCardMesh(card, isHuman && !this.gameState.isMaoDeFerroActive);
                this.scene.add(mesh);
                this.cardMeshes.set(card.id, mesh);

                const targetTransform = this.getPlayerCardTransform(p, cIdx, hand.length);
                const delay = (p * 3 + cIdx) * 0.07;

                this.anim.animateCardDeal(
                    mesh,
                    deckOrigin,
                    targetTransform.position,
                    targetTransform.rotation,
                    delay,
                    () => {
                        completedCount++;
                        if (completedCount === totalCards && onComplete) {
                            onComplete();
                        }
                    }
                );
            });
        }
    }

    getPlayerCardTransform(playerIndex, cardIndex, totalCards = 3) {
        const spacing = 0.13;
        const offset = (cardIndex - (totalCards - 1) / 2) * spacing;

        const transforms = [
            // Jogador 0: Humano (Sul)
            {
                position: new THREE.Vector3(offset, 0.88, 0.72),
                rotation: new THREE.Vector3(-Math.PI / 3, 0, -offset * 0.4)
            },
            // Jogador 1: Bot (Leste)
            {
                position: new THREE.Vector3(0.72, 0.88, offset),
                rotation: new THREE.Vector3(0, -Math.PI / 2, Math.PI / 3)
            },
            // Jogador 2: Parceiro (Norte)
            {
                position: new THREE.Vector3(-offset, 0.88, -0.72),
                rotation: new THREE.Vector3(Math.PI / 3, Math.PI, offset * 0.4)
            },
            // Jogador 3: Bot (Oeste)
            {
                position: new THREE.Vector3(-0.72, 0.88, -offset),
                rotation: new THREE.Vector3(0, Math.PI / 2, Math.PI / 3)
            }
        ];

        return transforms[playerIndex];
    }

    /**
     * Cria a malha tridimensional de uma carta com Canvas procedural de alta definição
     */
    createCardMesh(card, faceUp = true) {
        const width = 0.12;
        const height = 0.17;
        const depth = 0.002;

        const geo = new THREE.BoxGeometry(width, depth, height);

        // Texturas procedurais geradas via Canvas
        const frontTex = this.generateCardFaceTexture(card);
        const backTex = this.generateCardBackTexture();

        const sideMat = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.5 });
        const faceMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.3 });
        const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.4 });

        // Face positiva Y = frente, face negativa Y = verso
        const materials = [
            sideMat, sideMat,
            faceUp ? faceMat : backMat,
            faceUp ? backMat : faceMat,
            sideMat, sideMat
        ];

        const mesh = new THREE.Mesh(geo, materials);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { card, faceUp };

        return mesh;
    }

    generateCardFaceTexture(card) {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');

        // Fundo da carta branco marfim com cantos arredondados
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 256, 360);

        // Borda dourada sutil
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, 240, 344);

        const val = card.value;
        const sym = SUIT_SYMBOLS[card.suit] || '';
        const color = SUIT_COLORS[card.suit] || '#111111';

        ctx.fillStyle = color;

        // Canto superior esquerdo
        ctx.font = 'bold 36px "Russo One", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(val, 36, 48);
        ctx.font = '32px sans-serif';
        ctx.fillText(sym, 36, 84);

        // Canto inferior direito (invertido)
        ctx.save();
        ctx.translate(220, 312);
        ctx.rotate(Math.PI);
        ctx.font = 'bold 36px "Russo One", sans-serif';
        ctx.fillText(val, 0, 0);
        ctx.font = '32px sans-serif';
        ctx.fillText(sym, 0, 36);
        ctx.restore();

        // Símbolo central grande e elegante
        ctx.font = '100px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sym, 128, 180);

        const tex = new THREE.CanvasTexture(canvas);
        tex.anisotropy = 4;
        return tex;
    }

    generateCardBackTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');

        // Padrão clássico brasileiro de verso de baralho (Azul profundo e dourado)
        ctx.fillStyle = '#0d47a1';
        ctx.fillRect(0, 0, 256, 360);

        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, 236, 340);

        // Grade de losangos decorativos
        ctx.strokeStyle = 'rgba(255, 213, 79, 0.4)';
        ctx.lineWidth = 2;
        const step = 20;
        for (let x = -360; x < 500; x += step) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x + 360, 360);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(x, 360);
            ctx.lineTo(x + 360, 0);
            ctx.stroke();
        }

        // Emblema central Rei da Mesa
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath();
        ctx.arc(128, 180, 42, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0d47a1';
        ctx.font = 'bold 36px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👑', 128, 180);

        const tex = new THREE.CanvasTexture(canvas);
        tex.anisotropy = 4;
        return tex;
    }

    clear3DCards() {
        for (const [id, mesh] of this.cardMeshes) {
            this.scene.remove(mesh);
            mesh.geometry.dispose();
            if (Array.isArray(mesh.material)) {
                mesh.material.forEach(m => m.dispose());
            } else {
                mesh.material.dispose();
            }
        }
        this.cardMeshes.clear();
        this.tablePlayedMeshes = [];
    }

    updateHUDHand() {
        const myHand = this.gameState.hands[0];
        const canPlay = (this.gameState.currentTurn === 0) && (this.gameState.phase === 'playing');
        const canCover = TrucoRules.canPlayCovered(this.gameState.roundNumber);
        this.ui.updatePlayerHand(myHand, canPlay, canCover, this.gameState.vira);
    }

    /**
     * Processa a sequência de turnos
     */
    processTurn() {
        if (this.gameState.phase !== 'playing') return;

        const currentP = this.gameState.currentTurn;
        const isHuman = (currentP === 0);
        const playerObj = this.players[currentP];

        this.ui.updateTurnIndicator(playerObj.name, isHuman);
        this.updateHUDHand();

        if (isHuman) {
            // Turno do jogador humano: aguarda clique na carta ou no botão de truco
            return;
        }

        // Turno de Bot / IA
        const botAI = playerObj.ai;
        if (!botAI) return;

        const delay = botAI.getThinkingDelay();
        setTimeout(() => {
            if (this.gameState.phase !== 'playing' || this.gameState.currentTurn !== currentP) return;

            // 1. IA avalia pedir truco
            if (botAI.shouldCallTruco(this.gameState)) {
                this.handleAICallTruco(currentP);
                return;
            }

            // 2. IA escolhe carta para jogar
            const cardChoice = botAI.chooseCard(this.gameState);
            this.executePlayCard(currentP, cardChoice.cardIndex, cardChoice.covered);
        }, delay);
    }

    /**
     * Jogada de carta (Humano ou IA)
     */
    executePlayCard(playerIndex, cardIndex, covered = false) {
        const hand = this.gameState.hands[playerIndex];
        const cardToPlay = hand[cardIndex];
        if (!cardToPlay) return;

        const mesh = this.cardMeshes.get(cardToPlay.id);

        const playResult = this.gameState.playCard(playerIndex, cardIndex, covered);
        if (!playResult.success) {
            this.ui.showToast(playResult.reason, 'error');
            return;
        }

        // Animação 3D da carta voando até a mesa
        if (mesh) {
            this.tablePlayedMeshes.push(mesh);

            // Alvo na mesa com dispersão natural
            const numPlayed = this.gameState.currentRoundPlays.length;
            const targetPos = new THREE.Vector3(
                (Math.random() - 0.5) * 0.28,
                0.785 + numPlayed * 0.003,
                (Math.random() - 0.5) * 0.24
            );
            const targetRotY = (Math.random() - 0.5) * 1.2;

            // Se a carta foi jogada virada (coberta), vira a malha de bruços
            if (covered) {
                mesh.rotation.x = Math.PI / 2;
            }

            this.audio.playCardSlap();
            this.anim.animateCardPlay(mesh, targetPos, targetRotY);
        }

        // Movimento do personagem
        const charMesh = this.characterMeshes[playerIndex];
        if (charMesh && playerIndex !== 0) {
            // IA bate a carta na mesa
        }

        this.updateHUDHand();

        // Verifica se a rodada acabou
        if (playResult.roundEnded) {
            this.handleRoundEnd(playResult.roundResult, playResult.handEnded, playResult.handResult);
        } else {
            // Avança para o próximo jogador da rodada
            this.processTurn();
        }
    }

    handleHumanPlayCard(cardIndex, covered = false) {
        if (this.gameState.currentTurn !== 0 || this.gameState.phase !== 'playing') {
            this.ui.showToast('Aguarde a sua vez de jogar!', 'warning');
            return;
        }
        this.executePlayCard(0, cardIndex, covered);
    }

    /**
     * Resolução do fim de uma rodada
     */
    handleRoundEnd(roundResult, handEnded, handResult) {
        this.ui.updateRoundMarkers(this.gameState.rounds);

        if (roundResult.isTie) {
            this.ui.showToast('CANGA! Rodada empatada!', 'warning');
        } else {
            const winnerTeam = roundResult.winnerTeam;
            const winnerPlayer = this.players[roundResult.winnerPlayer];
            const teamName = winnerTeam === 0 ? 'Nossa Dupla' : 'Eles';
            this.ui.showToast(`${winnerPlayer.name} levou a rodada para ${teamName}!`, 'info');

            // Comemoração do personagem vencedor
            const charMesh = this.characterMeshes[roundResult.winnerPlayer];
            if (charMesh) this.anim.animateCharacterCelebrate(charMesh);
        }

        setTimeout(() => {
            if (handEnded) {
                this.handleHandEnd(handResult);
            } else {
                // Próxima rodada da mesma mão
                this.processTurn();
            }
        }, 1200);
    }

    /**
     * Resolução do fim de uma mão
     */
    handleHandEnd(handResult) {
        this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);

        const won = (handResult.winningTeam === 0);
        if (won) {
            this.audio.playVictoryFanfare();
            this.anim.createConfetti();
            this.ui.showToast(`Ganhamos a mão! +${this.gameState.handValue} ponto(s)!`, 'success');
        } else {
            this.audio.playDefeatSound();
            this.ui.showToast(`Adversários levaram a mão! +${this.gameState.handValue} ponto(s)!`, 'error');
        }

        this.checkGameOverOrNextHand();
    }

    checkGameOverOrNextHand() {
        if (this.gameState.phase === 'game_over') {
            const humanWon = (this.gameState.winner === 0);
            this.career.recordMatchResult(humanWon, this.gameState.handValue);
            this.ui.showGameOver(humanWon, this.gameState.scores[0], this.gameState.scores[1]);
        } else {
            setTimeout(() => {
                this.startNewHand();
            }, 2000);
        }
    }

    /**
     * Chamada de Truco pelo Humano
     */
    handleHumanCallTruco() {
        if (this.gameState.phase !== 'playing') return;

        const res = this.gameState.callTruco(0);
        if (!res.success) {
            this.ui.showToast(res.reason, 'warning');
            return;
        }

        this.audio.playTrucoBoom();
        this.audio.speak('TRUUUUCO!');
        this.ui.showTrucoCall('Você', res.proposedValue, false);

        // Desafio feito aos bots (Time 1: Jogador 1 e 3)
        setTimeout(() => {
            const responder = this.players[1].ai; // Zé Malandro responde
            const response = responder.shouldRespondTruco(this.gameState);

            this.ui.showSpeechBubble(responder.name, response.speech);
            this.audio.speak(response.speech);

            setTimeout(() => {
                const actionRes = this.gameState.respondTruco(1, response.action);
                if (response.action === 'accept') {
                    this.ui.showToast(`${responder.name} aceitou o truco! A mão vale ${actionRes.newHandValue}!`, 'warning');
                    this.ui.updateHandValue(actionRes.newHandValue);
                    this.processTurn();
                } else if (response.action === 'run') {
                    this.ui.showToast(`${responder.name} correu do truco! Vitória nossa!`, 'success');
                    this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
                    this.checkGameOverOrNextHand();
                } else if (response.action === 'raise') {
                    // Bot retrucou!
                    this.handleAICallTruco(1);
                }
            }, 1000);
        }, 1200);
    }

    /**
     * Chamada de Truco por um Bot (IA)
     */
    handleAICallTruco(callerIndex) {
        const res = this.gameState.callTruco(callerIndex);
        if (!res.success) return;

        const caller = this.players[callerIndex];
        const speechCategory = res.proposedValue === 3 ? 'TRUCO' :
                              res.proposedValue === 6 ? 'SEIS' :
                              res.proposedValue === 9 ? 'NOVE' : 'DOZE';

        const speech = caller.ai?.getSpeech(speechCategory) || 'TRUCO!';
        this.ui.showSpeechBubble(caller.name, speech);
        this.audio.playTrucoBoom();
        this.audio.speak(speech);

        // Animação de bater na mesa
        const charMesh = this.characterMeshes[callerIndex];
        if (charMesh) this.anim.animateCharacterSlapTable(charMesh);

        const challengedTeam = res.challengedTeam;
        if (challengedTeam === 0) {
            // Nós (humanos) devemos responder! Exibe modal com Aceitar, Correr ou Aumentar
            const nextRaise = NEXT_RAISE[res.proposedValue];
            this.ui.showTrucoCall(caller.name, res.proposedValue, true, nextRaise);
        } else {
            // Bot responde a bot (no caso de duplas de bot)
            setTimeout(() => {
                const responderIndex = 1;
                const responder = this.players[responderIndex].ai;
                const response = responder.shouldRespondTruco(this.gameState);
                this.gameState.respondTruco(responderIndex, response.action);
                this.processTurn();
            }, 1500);
        }
    }

    handleHumanRespondTruco(action) {
        const res = this.gameState.respondTruco(0, action);
        if (!res.success) {
            this.ui.showToast(res.reason, 'error');
            return;
        }

        if (action === 'accept') {
            this.ui.showToast(`Você aceitou! A mão vale ${res.newHandValue}!`, 'warning');
            this.audio.speak('Cai pra dentro!');
            this.ui.updateHandValue(res.newHandValue);
            this.processTurn();
        } else if (action === 'run') {
            this.ui.showToast('Você correu do truco.', 'info');
            this.audio.playDefeatSound();
            this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
            this.checkGameOverOrNextHand();
        } else if (action === 'raise') {
            this.audio.playTrucoBoom();
            this.audio.speak('Aqui é mais!');
            this.ui.showToast(`Você retrucou! Aumentou para ${res.proposedValue}!`, 'warning');

            // Adversário avalia o aumento
            setTimeout(() => {
                const bot = this.players[1].ai;
                const botResp = bot.shouldRespondTruco(this.gameState);
                this.ui.showSpeechBubble(bot.name, botResp.speech);
                this.audio.speak(botResp.speech);

                setTimeout(() => {
                    const finalRes = this.gameState.respondTruco(1, botResp.action);
                    if (botResp.action === 'accept') {
                        this.ui.showToast(`${bot.name} aceitou!`, 'warning');
                        this.ui.updateHandValue(finalRes.newHandValue);
                        this.processTurn();
                    } else {
                        this.ui.showToast(`${bot.name} correu! Vitória nossa!`, 'success');
                        this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
                        this.checkGameOverOrNextHand();
                    }
                }, 1000);
            }, 1200);
        }
    }

    handleHumanRespondMaoDeOnze(accept) {
        this.gameState.resolveMaoDeOnze(accept);
        if (accept) {
            this.ui.showToast('Mão de Onze aceita! Vale 3 pontos!', 'warning');
            this.processTurn();
        } else {
            this.ui.showToast('Você correu da Mão de Onze. 1 ponto para os adversários.', 'info');
            this.ui.updateScores(this.gameState.scores[0], this.gameState.scores[1]);
            this.checkGameOverOrNextHand();
        }
    }
}
