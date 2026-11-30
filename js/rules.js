/**
 * TRUCO BRASIL — REIS DA MESA
 * js/rules.js — Motor de Regras Oficiais do Truco Paulista
 */

import { Card, Deck, SEQUENCE } from './cards.js';

export const TRUCO_VALUES = {
    NORMAL: 1,
    TRUCO: 3,
    SEIS: 6,
    NOVE: 9,
    DOZE: 12
};

export const NEXT_RAISE = {
    [TRUCO_VALUES.NORMAL]: TRUCO_VALUES.TRUCO,
    [TRUCO_VALUES.TRUCO]: TRUCO_VALUES.SEIS,
    [TRUCO_VALUES.SEIS]: TRUCO_VALUES.NOVE,
    [TRUCO_VALUES.NOVE]: TRUCO_VALUES.DOZE,
    [TRUCO_VALUES.DOZE]: null
};

export const RUN_VALUES = {
    [TRUCO_VALUES.TRUCO]: 1,
    [TRUCO_VALUES.SEIS]: 3,
    [TRUCO_VALUES.NOVE]: 6,
    [TRUCO_VALUES.DOZE]: 9
};

export class TrucoRules {
    /**
     * Retorna qual valor é a manilha para determinado vira
     * @param {Card} vira 
     */
    static getManilhaValue(vira) {
        if (!vira) return null;
        const idx = SEQUENCE.indexOf(vira.value);
        if (idx === -1) return null;
        return SEQUENCE[(idx + 1) % SEQUENCE.length];
    }

    /**
     * Compara duas cartas
     * @returns {number} 1 se card1 vence, -1 se card2 vence, 0 se empate
     */
    static compareCards(card1, card2, vira) {
        if (!card1 && !card2) return 0;
        if (!card1) return -1;
        if (!card2) return 1;

        const str1 = card1.getStrength(vira);
        const str2 = card2.getStrength(vira);

        if (str1 > str2) return 1;
        if (str1 < str2) return -1;
        return 0; // Empate (canga)
    }

    /**
     * Determina o vencedor de uma rodada com base nas cartas jogadas
     * @param {Array<{player: number, card: Card}>} playedCards 
     * @param {Card} vira 
     * @returns {{winnerPlayer: number|null, winnerTeam: number|null, isTie: boolean, highestStrength: number}}
     */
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

        // Se mais de um jogador empatou com a maior força
        if (winners.length > 1) {
            // Verifica se são do mesmo time
            const team0Winners = winners.filter(w => w.player % 2 === 0);
            const team1Winners = winners.filter(w => w.player % 2 === 1);

            if (team0Winners.length > 0 && team1Winners.length > 0) {
                // Empate entre times diferentes! (Canga)
                return { winnerPlayer: null, winnerTeam: null, isTie: true, highestStrength: maxStrength };
            } else {
                // Empate entre parceiros da mesma dupla: a dupla vence a rodada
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

    /**
     * Determina o vencedor da mão a partir dos resultados das rodadas (melhor de 3)
     * Regras Paulistas Oficiais de Empate (Canga):
     * 1. Se a 1ª rodada empatar: quem vencer a 2ª rodada leva a mão.
     * 2. Se a 1ª empatou e a 2ª também: quem vencer a 3ª rodada leva a mão.
     * 3. Se todas as 3 rodadas empatarem: o mão da partida (primeiro a jogar na mão) vence.
     * 4. Se a 1ª teve vencedor e a 2ª empatou: o vencedor da 1ª leva a mão.
     * 5. Se a 1ª e 2ª tiveram vencedores diferentes (1x1) e a 3ª empatou: o vencedor da 1ª leva a mão.
     * 
     * @param {Array<{winnerTeam: number|null, isTie: boolean}>} roundResults 
     * @param {number} handStarterPlayer - jogador mão desta mão (0, 1, 2 ou 3)
     * @returns {{decided: boolean, winningTeam: number|null, reason: string}}
     */
    static getHandWinner(roundResults, handStarterPlayer = 0) {
        const starterTeam = handStarterPlayer % 2;
        const numRounds = roundResults.length;

        if (numRounds === 0) {
            return { decided: false, winningTeam: null, reason: 'Nenhuma rodada jogada' };
        }

        const r1 = roundResults[0];
        const r2 = numRounds >= 2 ? roundResults[1] : null;
        const r3 = numRounds >= 3 ? roundResults[2] : null;

        // Caso 1 rodada jogada: nunca decide a mão (a menos que seja desistência externa)
        if (numRounds === 1) {
            return { decided: false, winningTeam: null, reason: 'Primeira rodada concluída' };
        }

        // Caso 2 rodadas jogadas
        if (numRounds === 2) {
            // Se a mesma dupla venceu r1 e r2 -> Vitória 2x0
            if (!r1.isTie && !r2.isTie && r1.winnerTeam === r2.winnerTeam) {
                return { decided: true, winningTeam: r1.winnerTeam, reason: 'Vitória por 2 a 0' };
            }

            // Se r1 teve vencedor e r2 empatou -> Vencedor de r1 leva!
            if (!r1.isTie && r2.isTie) {
                return { decided: true, winningTeam: r1.winnerTeam, reason: 'Segunda rodada canguetou (empate): vencedor da 1ª leva' };
            }

            // Se r1 empatou e r2 teve vencedor -> Vencedor de r2 leva!
            if (r1.isTie && !r2.isTie) {
                return { decided: true, winningTeam: r2.winnerTeam, reason: 'Primeira canguetou: vencedor da 2ª leva' };
            }

            // Se r1 empatou e r2 empatou -> Vai para a 3ª rodada
            // Se r1 foi para time A e r2 para time B (1x1) -> Vai para a 3ª rodada
            return { decided: false, winningTeam: null, reason: 'Necessária 3ª rodada' };
        }

        // Caso 3 rodadas jogadas
        if (numRounds === 3) {
            // Se a 3ª rodada teve vencedor:
            if (!r3.isTie) {
                // Se r1 e r2 foram empatadas, quem vence r3 leva
                // Se estava 1x1, quem vence r3 leva
                return { decided: true, winningTeam: r3.winnerTeam, reason: 'Vencedor da 3ª rodada leva' };
            }

            // 3ª rodada empatou!
            // Subcaso A: 1ª e 2ª também empataram (empate triplo!)
            if (r1.isTie && r2.isTie) {
                return { decided: true, winningTeam: starterTeam, reason: 'Empate nas três rodadas: o mão da partida leva' };
            }

            // Subcaso B: Estava 1x1 e a 3ª empatou -> Quem venceu a 1ª leva!
            if (!r1.isTie) {
                return { decided: true, winningTeam: r1.winnerTeam, reason: 'Terceira rodada empatou: vencedor da 1ª leva' };
            }

            // Subcaso C: 1ª empatou, 2ª teve vencedor e 3ª empatou (já teria acabado na 2ª, mas por garantia)
            if (r1.isTie && !r2.isTie) {
                return { decided: true, winningTeam: r2.winnerTeam, reason: 'Vencedor da 2ª leva' };
            }
        }

        return { decided: false, winningTeam: null, reason: 'Em andamento' };
    }

    /**
     * Verifica se o jogo acabou (12 pontos atingidos)
     */
    static isGameOver(score0, score1) {
        return score0 >= 12 || score1 >= 12;
    }

    /**
     * Verifica condição de Mão de Onze
     */
    static isMaoDeOnze(score0, score1) {
        // Se ambos têm 11, é Mão de Ferro
        if (score0 === 11 && score1 === 11) return { maoDeOnze: false, maoDeFerro: true, team: null };
        if (score0 === 11) return { maoDeOnze: true, maoDeFerro: false, team: 0 };
        if (score1 === 11) return { maoDeOnze: true, maoDeFerro: false, team: 1 };
        return { maoDeOnze: false, maoDeFerro: false, team: null };
    }

    /**
     * Valida se uma jogada é permitida
     */
    static canPlayCovered(roundNumber) {
        // Carta coberta só é permitida na 2ª ou 3ª rodada, NUNCA na 1ª
        return roundNumber >= 1;
    }
}

/**
 * Estado completo de uma partida de Truco
 */
export class GameState {
    constructor() {
        this.deck = new Deck();
        this.scores = [0, 0]; // [Time 0 (Você + Parceiro), Time 1 (Adversários)]
        this.dealer = 0; // Jogador que dá as cartas (0, 1, 2, 3)
        this.handStarter = 1; // Primeiro a jogar na mão: (dealer + 1) % 4
        this.currentTurn = 1; // Jogador atual cujo turno é agora

        this.vira = null;
        this.manilhaValue = null;

        this.hands = [[], [], [], []]; // 3 cartas para cada jogador
        this.handValue = TRUCO_VALUES.NORMAL; // 1, 3, 6, 9 ou 12
        this.trucoCaller = null; // Jogador que pediu truco/aumento
        this.trucoChallengedTeam = null; // Time que deve responder ao truco

        this.rounds = []; // Resultados de cada rodada finalizada nesta mão
        this.currentRoundPlays = []; // Cartas jogadas na rodada atual [{player, card, covered}]
        this.roundNumber = 0; // 0, 1 ou 2

        this.allCardsPlayedInHand = []; // Memória de todas as cartas jogadas nesta mão

        this.isMaoDeOnzeActive = false;
        this.isMaoDeFerroActive = false;
        this.maoDeOnzeTeam = null;

        this.phase = 'idle'; // 'idle', 'dealing', 'playing', 'truco_pending', 'hand_over', 'game_over'
        this.winner = null; // Time vencedor do jogo quando game_over
    }

    startNewGame() {
        this.scores = [0, 0];
        this.dealer = Math.floor(Math.random() * 4);
        this.winner = null;
        this.startNewHand();
    }

    startNewHand() {
        // Rotaciona distribuidor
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

        // Prepara baralho e distribui
        this.deck.reset();
        this.deck.shuffle();

        this.hands = [[], [], [], []];
        for (let p = 0; p < 4; p++) {
            this.hands[p] = this.deck.draw(3);
        }

        this.vira = this.deck.drawVira();
        this.manilhaValue = TrucoRules.getManilhaValue(this.vira);

        // Verifica Mão de Onze e Mão de Ferro
        const status = TrucoRules.isMaoDeOnze(this.scores[0], this.scores[1]);
        this.isMaoDeOnzeActive = status.maoDeOnze;
        this.isMaoDeFerroActive = status.maoDeFerro;
        this.maoDeOnzeTeam = status.team;

        if (this.isMaoDeFerroActive) {
            // Mão de ferro vale 3 e todas as cartas são jogadas no escuro
            this.handValue = TRUCO_VALUES.TRUCO;
            for (let p = 0; p < 4; p++) {
                for (const card of this.hands[p]) {
                    card.covered = true;
                }
            }
            this.phase = 'playing';
        } else if (this.isMaoDeOnzeActive) {
            // Mão de onze: time com 11 decide se joga ou corre
            this.handValue = TRUCO_VALUES.TRUCO; // Vale 3 pontos se jogar
            this.phase = 'mao_de_onze';
        } else {
            this.phase = 'playing';
        }
    }

    /**
     * Resposta da Mão de Onze
     * @param {boolean} accept - true para jogar (vale 3), false para correr (adversário ganha 1)
     */
    resolveMaoDeOnze(accept) {
        if (!this.isMaoDeOnzeActive) return;

        if (accept) {
            this.phase = 'playing';
        } else {
            // Correu: o outro time ganha 1 ponto
            const opponentTeam = 1 - this.maoDeOnzeTeam;
            this.scores[opponentTeam] += 1;
            this.phase = 'hand_over';

            if (TrucoRules.isGameOver(this.scores[0], this.scores[1])) {
                this.phase = 'game_over';
                this.winner = this.scores[0] >= 12 ? 0 : 1;
            }
        }
    }

    /**
     * Joga uma carta da mão do jogador atual
     */
    playCard(playerIndex, cardIndex, covered = false) {
        if (this.phase !== 'playing') return { success: false, reason: 'Fase incompatível' };
        if (playerIndex !== this.currentTurn) return { success: false, reason: 'Não é o turno deste jogador' };

        const hand = this.hands[playerIndex];
        if (cardIndex < 0 || cardIndex >= hand.length) return { success: false, reason: 'Carta inválida' };

        // Carta coberta só na 2ª e 3ª rodada
        const isCovered = covered && TrucoRules.canPlayCovered(this.roundNumber);

        const card = hand.splice(cardIndex, 1)[0];
        card.covered = isCovered;

        const play = { player: playerIndex, card, covered: isCovered };
        this.currentRoundPlays.push(play);
        this.allCardsPlayedInHand.push(play);

        // Próximo turno na rodada ou fim da rodada
        if (this.currentRoundPlays.length < 4) {
            this.currentTurn = (this.currentTurn + 1) % 4;
            return { success: true, roundEnded: false, handEnded: false, play };
        } else {
            // Rodada completa! (4 cartas jogadas)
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

    /**
     * Resolve a rodada atual
     */
    resolveCurrentRound() {
        const result = TrucoRules.getRoundWinner(this.currentRoundPlays, this.vira);
        this.rounds.push(result);

        // Se a rodada teve vencedor, ele começa a próxima rodada
        if (!result.isTie && result.winnerPlayer !== null) {
            this.currentTurn = result.winnerPlayer;
        } else {
            // Se empatou, quem jogou primeiro na rodada anterior começa a próxima
            const firstPlay = this.currentRoundPlays[0];
            this.currentTurn = firstPlay ? firstPlay.player : this.handStarter;
        }

        this.currentRoundPlays = [];
        this.roundNumber++;

        return result;
    }

    /**
     * Verifica se a mão foi decidida
     */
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

    /**
     * Pedido de Truco / Seis / Nove / Doze
     */
    callTruco(playerIndex) {
        if (this.phase !== 'playing') return { success: false, reason: 'Não é possível pedir truco agora' };
        if (this.isMaoDeOnzeActive || this.isMaoDeFerroActive) {
            return { success: false, reason: 'Proibido pedir truco na Mão de Onze ou de Ferro' };
        }

        const callerTeam = playerIndex % 2;
        // O time desafiador não pode pedir truco de novo se foi o último a aumentar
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

    /**
     * Resposta ao Truco: 'accept', 'run', ou 'raise'
     */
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
            // Quem corre perde a mão e concede os pontos do valor antes do aumento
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
            // Aumenta a aposta (ex: de Truco para Seis)
            const nextAfterCurrent = NEXT_RAISE[this.handValue];
            const nextAfterRaise = NEXT_RAISE[nextAfterCurrent];

            if (!nextAfterRaise) {
                return { success: false, reason: 'Não é possível aumentar mais (limite 12)' };
            }

            this.handValue = nextAfterCurrent; // Aceita tacitamente o anterior e sobe
            this.trucoCaller = responderPlayer;
            this.trucoChallengedTeam = 1 - responderTeam;
            // Permanece em truco_pending para a outra dupla responder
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
