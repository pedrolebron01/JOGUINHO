/**
 * TRUCO BRASIL — REIS DA MESA
 * js/career.js — Modo Carreira, Progressão, Conquistas e Estatísticas
 */

export const CHAPTERS = [
    {
        id: 'boteco_seu_ze',
        title: 'Capítulo 1: Boteco do Seu Zé',
        subtitle: 'Onde todo grande truqueiro começa',
        description: 'Você entra no boteco da esquina com coragem e três cartas na mão. Ganhe respeito nas mesas de fórmica.',
        environment: 'boteco',
        matchesRequired: 3,
        opponents: ['ze_malandro', 'compadre_joao', 'pedrinho'],
        rewardXP: 500,
        unlockCardStyle: 'classico_boteco'
    },
    {
        id: 'churrasco_domingo',
        title: 'Capítulo 2: Churrasco de Domingo',
        subtitle: 'Truco entre amigos e risadas',
        description: 'Cheiro de churrasco, cerveja gelada e a família reunida em volta da mesa. Mostre que você sabe jogar sério.',
        environment: 'churrasco',
        matchesRequired: 4,
        opponents: ['dona_maria', 'pedrinho', 'rafa_samba'],
        rewardXP: 800,
        unlockCardStyle: 'ouro_canarinho'
    },
    {
        id: 'fazenda_interior',
        title: 'Capítulo 3: Fazenda do Interior',
        subtitle: 'A sabedoria do sertão paulista',
        description: 'Mesa pesada de ipê sob o alpendre. O Seu Antônio é uma lenda viva do truco caipira.',
        environment: 'fazenda',
        matchesRequired: 4,
        opponents: ['seu_antonio', 'bia_silva', 'compadre_joao'],
        rewardXP: 1200,
        unlockCardStyle: 'madeira_rustica'
    },
    {
        id: 'praca_central',
        title: 'Capítulo 4: Torneio da Praça Central',
        subtitle: 'A cidade inteira está assistindo',
        description: 'Bancos de cimento, torcida em volta e apostas de orgulho. Aqui um blefe errado custa a reputação.',
        environment: 'praca',
        matchesRequired: 5,
        opponents: ['bia_silva', 'rafa_samba', 'ze_malandro'],
        rewardXP: 2000,
        unlockCardStyle: 'veludo_azul'
    },
    {
        id: 'arena_campeoes',
        title: 'Capítulo 5: Arena dos Campeões',
        subtitle: 'A Grande Final Nacional de Truco',
        description: 'Holofotes, troféu dourado e a consagração máxima. Enfrente o invicto Mestre Zeca e torne-se o Rei da Mesa.',
        environment: 'arena',
        matchesRequired: 5,
        opponents: ['mestre_zeca', 'seu_antonio', 'bia_silva'],
        rewardXP: 5000,
        unlockCardStyle: 'rei_da_mesa_ouro'
    }
];

export const ACHIEVEMENTS = [
    { id: 'first_win', title: 'Primeira de Muitas', desc: 'Venceu sua primeira partida de truco', icon: '🏆' },
    { id: 'truco_master', title: 'Grito de Guerra', desc: 'Pediu TRUCO e venceu a mão', icon: '⚡' },
    { id: 'doze_legend', title: 'AQUI É DOZE!', desc: 'Venceu uma mão valendo 12 pontos', icon: '🔥' },
    { id: 'zap_power', title: 'Poder do Zap', desc: 'Venceu uma rodada com o 4 de Paus (Zap)', icon: '♣' },
    { id: 'clean_sheet', title: 'Passeio', desc: 'Venceu uma partida por 12 a 0', icon: '⭐' },
    { id: 'career_complete', title: 'Rei da Mesa', desc: 'Completou todos os 5 capítulos da carreira', icon: '👑' }
];

export class CareerManager {
    constructor() {
        this.storageKey = 'truco_brasil_career_v1';
        this.data = this.loadData();
    }

    loadData() {
        const defaults = {
            currentChapterIndex: 0,
            chapterWins: [0, 0, 0, 0, 0],
            totalMatches: 0,
            wins: 0,
            losses: 0,
            trucosCalled: 0,
            trucosWon: 0,
            xp: 0,
            level: 1,
            unlockedCards: ['classico_boteco'],
            unlockedEnvironments: ['boteco'],
            unlockedCharacters: ['ze_malandro', 'dona_maria', 'pedrinho', 'compadre_joao'],
            achievements: []
        };

        try {
            const raw = localStorage.getItem(this.storageKey);
            if (raw) return { ...defaults, ...JSON.parse(raw) };
        } catch (e) {
            console.warn('Erro ao carregar dados do LocalStorage:', e);
        }
        return defaults;
    }

    saveData() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.data));
        } catch (e) {
            console.warn('Erro ao salvar no LocalStorage:', e);
        }
    }

    addXP(amount) {
        this.data.xp += amount;
        // Level up a cada 1000 XP
        const newLevel = Math.floor(this.data.xp / 1000) + 1;
        if (newLevel > this.data.level) {
            this.data.level = newLevel;
        }
        this.saveData();
    }

    recordMatchResult(won, handMaxPoints = 1) {
        this.data.totalMatches++;
        if (won) {
            this.data.wins++;
            this.addXP(250);

            // Registra progresso no capítulo atual
            const chapIdx = this.data.currentChapterIndex;
            this.data.chapterWins[chapIdx] = (this.data.chapterWins[chapIdx] || 0) + 1;

            const currentChap = CHAPTERS[chapIdx];
            if (currentChap && this.data.chapterWins[chapIdx] >= currentChap.matchesRequired) {
                // Desbloqueia próximo capítulo
                if (chapIdx + 1 < CHAPTERS.length) {
                    this.data.currentChapterIndex = chapIdx + 1;
                    const nextChap = CHAPTERS[chapIdx + 1];
                    if (!this.data.unlockedEnvironments.includes(nextChap.environment)) {
                        this.data.unlockedEnvironments.push(nextChap.environment);
                    }
                }
                if (!this.data.unlockedCards.includes(currentChap.unlockCardStyle)) {
                    this.data.unlockedCards.push(currentChap.unlockCardStyle);
                }
                this.addXP(currentChap.rewardXP);
            }

            this.checkAchievement('first_win');
            if (handMaxPoints >= 12) this.checkAchievement('doze_legend');
            if (this.data.currentChapterIndex >= CHAPTERS.length - 1 &&
                this.data.chapterWins[CHAPTERS.length - 1] >= CHAPTERS[CHAPTERS.length - 1].matchesRequired) {
                this.checkAchievement('career_complete');
            }
        } else {
            this.data.losses++;
            this.addXP(50);
        }

        this.saveData();
    }

    checkAchievement(achId) {
        if (!this.data.achievements.includes(achId)) {
            this.data.achievements.push(achId);
            this.addXP(300);
            this.saveData();
            return ACHIEVEMENTS.find(a => a.id === achId);
        }
        return null;
    }

    getCurrentChapter() {
        return CHAPTERS[this.data.currentChapterIndex] || CHAPTERS[0];
    }

    getStats() {
        const winRate = this.data.totalMatches > 0
            ? Math.round((this.data.wins / this.data.totalMatches) * 100)
            : 0;

        return {
            ...this.data,
            winRate
        };
    }
}
