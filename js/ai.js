/**
 * TRUCO BRASIL — REIS DA MESA
 * js/ai.js — Inteligência Artificial com Personalidades e Falas Brasileiras
 */

import { TrucoRules, TRUCO_VALUES, NEXT_RAISE } from './rules.js';

export const AI_DIFFICULTY = {
    INICIANTE: 'iniciante',
    INTERMEDIARIO: 'intermediario',
    AVANCADO: 'avancado',
    LENDARIO: 'lendario'
};

export const AI_PERSONALITY = {
    AGRESSIVO: 'agressivo',       // Blefa muito, pede truco com facilidade
    CONSERVADOR: 'conservador',   // Só pede truco com manilha alta, corre fácil
    EQUILIBRADO: 'equilibrado',   // Pondera riscos e benefícios
    IMPREVISIVEL: 'imprevisivel'  // Caótico, varia jogadas para confundir
};

export const BRAZILIAN_VOICES = {
    TRUCO: [
        'TRUUUCO LADRÃO!',
        'TRUCO NA CARA!',
        'Cai pra dentro! TRUCO!',
        'Chora na rampa! É TRUUCO!',
        'Bate na mesa! TRUCO!',
        'Quero ver peito de aço! TRUCO!',
        'TRUCO, e não aceito choro!'
    ],
    SEIS: [
        'MANDA SEIS ENTÃO!',
        'AQUI É SEIS, RAPAZ!',
        'SEIS PRA CALAR A BOCA!',
        'SEIS! Desce ou corre!',
        'QUERO SEIS!'
    ],
    NOVE: [
        'ENTÃO TOMA NOVE!',
        'MANDA NOVE PRA ACABAR!',
        'É NOVE NA TESTA!',
        'NOVE! Vai peitar?'
    ],
    DOZE: [
        'DOZE! DOZE NELES!',
        'AQUI É DOZE OU NADA!',
        'DOZE PRA MANDAR EMBORA!',
        'ACABOU O BLEFE: É DOZE!'
    ],
    ACCEPT: [
        'Vem que tem!',
        'Cai pra dentro!',
        'Desce macio!',
        'Tô esperando!',
        'Pode deitar a carta!',
        'Tô calçado!'
    ],
    RUN: [
        'Hoje não...',
        'Essa eu passo, tá muito feia.',
        'Guarda o choro pra próxima.',
        'Vou te dar esse ponto de esmola.',
        'Melhor correr do que perder tudo.'
    ],
    CELEBRATION: [
        'ESSA MESA É NOSSA!',
        'Respeita quem tem história!',
        'Mais fácil que tirar doce de criança!',
        'Chupa que a cana é doce!',
        'Jogou como nunca, perdeu como sempre!'
    ],
    DEFEAT: [
        'Deram sorte dessa vez...',
        'O baralho tava marcado, só pode!',
        'Na próxima vocês não escapam!',
        'Essa doeu no bolso...'
    ],
    COMPLIMENT_PARTNER: [
        'Boa jogada, parceiro!',
        'É isso aí, tamo junto!',
        'Jogou o fino!',
        'Matou a pau!'
    ],
    PROVOKE: [
        'Tá com medo, é?',
        'O suor tá escorrendo na testa!',
        'Quer uma água com açúcar?',
        'Pede a bênção pro papai!'
    ]
};

export class AIPlayer {
    /**
     * @param {number} playerIndex - 0, 1, 2, 3
     * @param {string} difficulty - 'iniciante', 'intermediario', 'avancado', 'lendario'
     * @param {string} personality - 'agressivo', 'conservador', 'equilibrado', 'imprevisivel'
     * @param {string} name - Nome de exibição
     */
    constructor(playerIndex, difficulty = AI_DIFFICULTY.INTERMEDIARIO, personality = AI_PERSONALITY.EQUILIBRADO, name = 'Bot') {
        this.playerIndex = playerIndex;
        this.team = playerIndex % 2;
        this.partnerIndex = (playerIndex + 2) % 4;
        this.difficulty = difficulty;
        this.personality = personality;
        this.name = name;
    }

    /**
     * Retorna frase aleatória de uma categoria
     */
    getSpeech(category) {
        const list = BRAZILIAN_VOICES[category];
        if (!list || list.length === 0) return '';
        return list[Math.floor(Math.random() * list.length)];
    }

    /**
     * Retorna delay de "pensamento" humano realista (em ms)
     */
    getThinkingDelay() {
        const base = {
            [AI_DIFFICULTY.INICIANTE]: 900,
            [AI_DIFFICULTY.INTERMEDIARIO]: 1200,
            [AI_DIFFICULTY.AVANCADO]: 1000,
            [AI_DIFFICULTY.LENDARIO]: 700
        }[this.difficulty] || 1000;

        return base + Math.random() * 800;
    }

    /**
     * Avalia a força de uma mão de 0 a 100
     */
    evaluateHand(hand, vira) {
        if (!hand || hand.length === 0) return 0;
        let score = 0;
        let manilhasCount = 0;

        for (const card of hand) {
            const str = card.getStrength(vira);
            if (str >= 100) {
                // É manilha!
                manilhasCount++;
                // Zap vale mais
                score += (str - 99) * 22; // 22 a 88 pts
            } else {
                // Cartas normais: 3=10, 2=9, A=8... 4=1
                score += str * 2.5; // até 25 pts
            }
        }

        if (manilhasCount >= 2) score += 20; // Bônus de múltiplas manilhas
        return Math.min(100, Math.round(score));
    }

    /**
     * Decide se deve pedir Truco ou Aumento
     */
    shouldCallTruco(gameState) {
        const hand = gameState.hands[this.playerIndex];
        const vira = gameState.vira;
        const handScore = this.evaluateHand(hand, vira);
        const currentVal = gameState.handValue;

        // Na mão de onze ou ferro é proibido pedir truco
        if (gameState.isMaoDeOnzeActive || gameState.isMaoDeFerroActive) return false;

        // Se já foi atingido o valor máximo
        if (!NEXT_RAISE[currentVal]) return false;

        // Se o parceiro acabou de pedir
        if (gameState.trucoCaller === this.partnerIndex) return false;

        // Ajustes por personalidade
        let aggressiveness = 0;
        if (this.personality === AI_PERSONALITY.AGRESSIVO) aggressiveness = 18;
        if (this.personality === AI_PERSONALITY.CONSERVADOR) aggressiveness = -15;
        if (this.personality === AI_PERSONALITY.IMPREVISIVEL) aggressiveness = (Math.random() * 30) - 15;

        // Blefe probabilístico
        const bluffChance = {
            [AI_DIFFICULTY.INICIANTE]: 0.10,
            [AI_DIFFICULTY.INTERMEDIARIO]: 0.20,
            [AI_DIFFICULTY.AVANCADO]: 0.30,
            [AI_DIFFICULTY.LENDARIO]: 0.25
        }[this.difficulty] || 0.15;

        const isBluffing = Math.random() < (bluffChance + (aggressiveness / 100));

        // Rodada 1: pede truco se mão muito forte ou blefe
        if (gameState.roundNumber === 0) {
            if (handScore >= 60 || (isBluffing && handScore >= 25)) {
                return true;
            }
        }

        // Rodada 2: se venceu a primeira rodada e tem carta razoável
        if (gameState.roundNumber === 1) {
            const wonFirst = gameState.rounds[0] && gameState.rounds[0].winnerTeam === this.team;
            if (wonFirst && (handScore >= 35 || isBluffing)) {
                return true;
            }
        }

        // Rodada 3: decisiva
        if (gameState.roundNumber === 2) {
            if (handScore >= 45 || isBluffing) {
                return true;
            }
        }

        return false;
    }

    /**
     * Decide como responder a um Truco: 'accept', 'run', ou 'raise'
     */
    shouldRespondTruco(gameState) {
        const hand = gameState.hands[this.playerIndex];
        const vira = gameState.vira;
        const handScore = this.evaluateHand(hand, vira);
        const proposedVal = NEXT_RAISE[gameState.handValue];

        let threshold = 35; // Nível base de corte para aceitar
        if (this.personality === AI_PERSONALITY.AGRESSIVO) threshold -= 12;
        if (this.personality === AI_PERSONALITY.CONSERVADOR) threshold += 15;

        // Se nosso time venceu a 1ª rodada, aceitamos com mais facilidade
        if (gameState.rounds.length > 0 && gameState.rounds[0].winnerTeam === this.team) {
            threshold -= 15;
        }

        // Se a mão for excelente, podemos até aumentar (retrucar)
        const canRaiseMore = !!NEXT_RAISE[proposedVal];
        if (canRaiseMore && handScore >= 80 && Math.random() < 0.6) {
            const speech = proposedVal === TRUCO_VALUES.TRUCO ? 'SEIS' :
                           proposedVal === TRUCO_VALUES.SEIS ? 'NOVE' : 'DOZE';
            return { action: 'raise', speech: this.getSpeech(speech) };
        }

        if (handScore >= threshold) {
            return { action: 'accept', speech: this.getSpeech('ACCEPT') };
        } else {
            return { action: 'run', speech: this.getSpeech('RUN') };
        }
    }

    /**
     * Decide se joga ou corre na Mão de Onze
     */
    decideMaoDeOnze(gameState) {
        const hand = gameState.hands[this.playerIndex];
        const handScore = this.evaluateHand(hand, gameState.vira);

        // Na mão de onze, se tiver pelo menos uma manilha ou 3 forte, vale o risco
        if (handScore >= 38) {
            return { accept: true, speech: 'Vamos pro jogo! Essa a gente não corre!' };
        }
        return { accept: false, speech: 'Mão muito ruim, melhor entregar um ponto só.' };
    }

    /**
     * Escolhe a melhor carta para jogar
     * @param {GameState} gameState 
     * @returns {{cardIndex: number, covered: boolean}}
     */
    chooseCard(gameState) {
        const hand = gameState.hands[this.playerIndex];
        const vira = gameState.vira;
        const currentPlays = gameState.currentRoundPlays;
        const roundNumber = gameState.roundNumber;

        if (hand.length === 1) {
            return { cardIndex: 0, covered: false };
        }

        // Ordena índices das cartas por força
        const indexedCards = hand.map((card, idx) => ({
            index: idx,
            card,
            strength: card.getStrength(vira)
        })).sort((a, b) => a.strength - b.strength); // Crescente: menor -> maior

        // Se for o primeiro a jogar na rodada (mão da rodada)
        if (currentPlays.length === 0) {
            if (roundNumber === 0) {
                // Primeira rodada:
                // Estratégia brasileira:
                // Se agressivo: joga a mais forte logo para garantir a 1ª
                // Se intermediário/equilibrado: joga a intermediária ou maior
                if (this.personality === AI_PERSONALITY.AGRESSIVO || this.difficulty === AI_DIFFICULTY.LENDARIO) {
                    // Joga a maior não-manilha, ou menor manilha
                    return { cardIndex: indexedCards[indexedCards.length - 1].index, covered: false };
                }
                // Joga do meio
                const mid = Math.floor(indexedCards.length / 2);
                return { cardIndex: indexedCards[mid].index, covered: false };
            } else if (roundNumber === 1) {
                // Segunda rodada: se venceu a primeira, tenta matar com a maior
                return { cardIndex: indexedCards[indexedCards.length - 1].index, covered: false };
            } else {
                // Terceira rodada: só restou o que tiver de melhor
                return { cardIndex: indexedCards[indexedCards.length - 1].index, covered: false };
            }
        }

        // Se já há cartas na mesa nesta rodada:
        // Encontra a maior carta atualmente na mesa
        let tableHighest = -1;
        let tableWinnerPlayer = -1;

        for (const p of currentPlays) {
            const s = p.card.getStrength(vira);
            if (s > tableHighest) {
                tableHighest = s;
                tableWinnerPlayer = p.player;
            }
        }

        const isPartnerWinning = tableWinnerPlayer !== -1 && (tableWinnerPlayer % 2 === this.team);

        // Se o parceiro já está ganhando a mesa:
        if (isPartnerWinning) {
            // Se o parceiro está com uma manilha alta (Zap ou Copeta), joga a carta mais fraca para economizar!
            if (tableHighest >= 102) {
                return { cardIndex: indexedCards[0].index, covered: false };
            }
            // Se o parceiro tá ganhando com carta média e somos o último a jogar:
            if (currentPlays.length === 3) {
                // Somos o último, a mesa é nossa! Descarta a menor
                return { cardIndex: indexedCards[0].index, covered: false };
            }
        }

        // Se precisamos matar a carta do adversário:
        // Procura a menor carta que consiga superar a maior da mesa
        const winningCandidates = indexedCards.filter(c => c.strength > tableHighest);

        if (winningCandidates.length > 0) {
            // Temos carta que ganha! Joga a menor que ainda ganha (economia de cartas)
            return { cardIndex: winningCandidates[0].index, covered: false };
        } else {
            // Nenhuma carta nossa ganha da mesa atual:
            // Procura empatar (cangar) se for a 1ª rodada
            const tieCandidates = indexedCards.filter(c => c.strength === tableHighest);
            if (tieCandidates.length > 0 && roundNumber === 0) {
                return { cardIndex: tieCandidates[0].index, covered: false };
            }

            // Não ganha nem empata: descarta a menor carta!
            // Na 2ª rodada, se permitido, pode jogar coberta para esconder o jogo
            const canCover = TrucoRules.canPlayCovered(roundNumber) && (this.difficulty === AI_DIFFICULTY.AVANCADO || this.difficulty === AI_DIFFICULTY.LENDARIO);
            return {
                cardIndex: indexedCards[0].index,
                covered: canCover && Math.random() < 0.4
            };
        }
    }
}
