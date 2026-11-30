/**
 * TRUCO BRASIL — REIS DA MESA
 * js/cards.js — Sistema de Cartas e Baralho para Truco Paulista
 */

export const SUITS = {
    PAUS: 'paus',       // Zap (Manilha mais forte)
    COPAS: 'copas',     // Copeta
    ESPADAS: 'espadas', // Espadilha
    OUROS: 'ouros'      // Picafumo (Manilha menos forte)
};

export const SUIT_SYMBOLS = {
    [SUITS.PAUS]: '♣',
    [SUITS.COPAS]: '♥',
    [SUITS.ESPADAS]: '♠',
    [SUITS.OUROS]: '♦'
};

export const SUIT_COLORS = {
    [SUITS.PAUS]: '#1e1e1e',
    [SUITS.COPAS]: '#d32f2f',
    [SUITS.ESPADAS]: '#1e1e1e',
    [SUITS.OUROS]: '#d32f2f'
};

// Nomes e apelidos tradicionais das manilhas
export const MANILHA_NAMES = {
    [SUITS.PAUS]: 'Zap (Gato)',
    [SUITS.COPAS]: 'Copeta',
    [SUITS.ESPADAS]: 'Espadilha',
    [SUITS.OUROS]: 'Pica-fumo'
};

// Sequência do baralho paulista para definição da vira/manilha
// 4 -> 5 -> 6 -> 7 -> Q -> J -> K -> A -> 2 -> 3 -> 4
export const SEQUENCE = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];

// Força base das cartas normais (da mais fraca para a mais forte)
// 4 < 5 < 6 < 7 < Q < J < K < A < 2 < 3
export const BASE_STRENGTH = {
    '4': 1,
    '5': 2,
    '6': 3,
    '7': 4,
    'Q': 5,
    'J': 6,
    'K': 7,
    'A': 8,
    '2': 9,
    '3': 10
};

// Força das manilhas baseada no naipe (da mais fraca para a mais forte)
// Ouros < Espadas < Copas < Paus
export const MANILHA_SUIT_STRENGTH = {
    [SUITS.OUROS]: 100,
    [SUITS.ESPADAS]: 101,
    [SUITS.COPAS]: 102,
    [SUITS.PAUS]: 103
};

export class Card {
    /**
     * @param {string} value - '4','5','6','7','Q','J','K','A','2','3'
     * @param {string} suit - 'paus','copas','espadas','ouros'
     * @param {boolean} covered - se a carta foi jogada coberta (no escuro)
     */
    constructor(value, suit, covered = false) {
        this.value = String(value).toUpperCase();
        this.suit = suit.toLowerCase();
        this.covered = covered;
        this.id = `${this.value}_${this.suit}`;
    }

    getDisplayValue() {
        if (this.covered) return '?';
        return this.value;
    }

    getSuitSymbol() {
        if (this.covered) return '';
        return SUIT_SYMBOLS[this.suit] || '';
    }

    getSuitColor() {
        return SUIT_COLORS[this.suit] || '#000000';
    }

    getSuitName() {
        switch (this.suit) {
            case SUITS.PAUS: return 'Paus';
            case SUITS.COPAS: return 'Copas';
            case SUITS.ESPADAS: return 'Espadas';
            case SUITS.OUROS: return 'Ouros';
            default: return this.suit;
        }
    }

    getValueName() {
        switch (this.value) {
            case '4': return 'Quatro';
            case '5': return 'Cinco';
            case '6': return 'Seis';
            case '7': return 'Sete';
            case 'Q': return 'Dama';
            case 'J': return 'Valete';
            case 'K': return 'Rei';
            case 'A': return 'Ás';
            case '2': return 'Dois';
            case '3': return 'Três';
            default: return this.value;
        }
    }

    /**
     * Verifica se a carta é manilha dado o vira
     * @param {Card} viraCard 
     */
    isManilha(viraCard) {
        if (!viraCard) return false;
        const viraIdx = SEQUENCE.indexOf(viraCard.value);
        if (viraIdx === -1) return false;
        const manilhaIdx = (viraIdx + 1) % SEQUENCE.length;
        return this.value === SEQUENCE[manilhaIdx];
    }

    /**
     * Retorna a força numérica da carta para ordenação e comparação
     * @param {Card} viraCard 
     */
    getStrength(viraCard) {
        if (this.covered) return 0; // Carta coberta perde de qualquer carta normal

        if (this.isManilha(viraCard)) {
            return MANILHA_SUIT_STRENGTH[this.suit] || 100;
        }

        return BASE_STRENGTH[this.value] || 0;
    }

    /**
     * Retorna nome amigável (ex: "Zap (4 de Paus)" ou "Sete de Copas")
     */
    getFullName(viraCard = null) {
        if (this.covered) return 'Carta Coberta';
        if (viraCard && this.isManilha(viraCard)) {
            const manilhaName = MANILHA_NAMES[this.suit] || 'Manilha';
            return `${this.value} de ${this.getSuitName()} [${manilhaName}]`;
        }
        return `${this.getValueName()} de ${this.getSuitName()}`;
    }

    toString() {
        return `${this.value}${this.getSuitSymbol()}`;
    }

    equals(other) {
        if (!other) return false;
        return this.value === other.value && this.suit === other.suit;
    }

    clone() {
        return new Card(this.value, this.suit, this.covered);
    }
}

export class Deck {
    constructor() {
        this.cards = [];
        this.reset();
    }

    /**
     * Inicializa o baralho paulista limpo de 40 cartas (sem 8, 9 e 10)
     */
    reset() {
        this.cards = [];
        const suits = [SUITS.PAUS, SUITS.COPAS, SUITS.ESPADAS, SUITS.OUROS];
        for (const value of SEQUENCE) {
            for (const suit of suits) {
                this.cards.push(new Card(value, suit));
            }
        }
    }

    /**
     * Embaralhamento de Fisher-Yates de alta qualidade
     */
    shuffle() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
        return this;
    }

    /**
     * Puxa 'count' cartas do topo
     */
    draw(count = 1) {
        const drawn = [];
        for (let i = 0; i < count; i++) {
            if (this.cards.length > 0) {
                drawn.push(this.cards.pop());
            }
        }
        return drawn;
    }

    /**
     * Puxa a carta do vira
     */
    drawVira() {
        return this.cards.pop();
    }

    get remaining() {
        return this.cards.length;
    }
}
