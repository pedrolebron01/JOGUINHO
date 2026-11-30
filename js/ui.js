/**
 * TRUCO BRASIL — REIS DA MESA
 * js/ui.js — Gerenciamento da Interface, HUD, Modais e Telas
 */

import { TRUCO_VALUES, NEXT_RAISE } from './rules.js';
import { SUIT_SYMBOLS, SUIT_COLORS } from './cards.js';

export class UISystem {
    constructor() {
        this.callbacks = {
            onPlayCard: null,
            onCallTruco: null,
            onRespondTruco: null,
            onRespondMaoDeOnze: null,
            onStartQuickGame: null,
            onStartCareerGame: null,
            onRestart: null,
            onSettingsChange: null
        };

        this.currentScreen = 'loading';
        this.initDOMElements();
        this.bindEvents();
    }

    initDOMElements() {
        // Telas principais
        this.screenLoading = document.getElementById('screen-loading');
        this.screenMenu = document.getElementById('screen-menu');
        this.screenGame = document.getElementById('screen-game');
        this.modalCareer = document.getElementById('modal-career');
        this.modalSettings = document.getElementById('modal-settings');
        this.modalTutorial = document.getElementById('modal-tutorial');
        this.modalStats = document.getElementById('modal-stats');
        this.modalCredits = document.getElementById('modal-credits');
        this.modalCustomization = document.getElementById('modal-customization');
        this.modalPause = document.getElementById('modal-pause');

        // HUD do Jogo
        this.scoreTeam0 = document.getElementById('hud-score-nos');
        this.scoreTeam1 = document.getElementById('hud-score-eles');
        this.handValueBadge = document.getElementById('hud-hand-value');
        this.turnIndicator = document.getElementById('hud-turn-indicator');
        this.viraContainer = document.getElementById('hud-vira-card');
        this.manilhaInfo = document.getElementById('hud-manilha-info');
        this.handCardsContainer = document.getElementById('hud-hand-cards');
        this.btnTruco = document.getElementById('btn-truco');
        this.btnPause = document.getElementById('btn-pause');
        this.roundMarkers = document.getElementById('hud-round-markers');

        // Modais de Ação em Jogo
        this.trucoCallOverlay = document.getElementById('truco-call-overlay');
        this.trucoCallText = document.getElementById('truco-call-text');
        this.trucoCallerName = document.getElementById('truco-caller-name');
        this.trucoActionButtons = document.getElementById('truco-action-buttons');

        this.maoDeOnzeModal = document.getElementById('mao-de-onze-modal');
        this.maoDeOnzeDesc = document.getElementById('mao-de-onze-desc');

        this.resultOverlay = document.getElementById('result-overlay');
        this.resultTitle = document.getElementById('result-title');
        this.resultSubtitle = document.getElementById('result-subtitle');

        this.speechBubble = document.getElementById('speech-bubble');
    }

    bindEvents() {
        // Botões do Menu Principal
        document.getElementById('btn-menu-jogar')?.addEventListener('click', () => {
            this.callbacks.onStartQuickGame?.();
        });

        document.getElementById('btn-menu-carreira')?.addEventListener('click', () => {
            this.showModal('career');
        });

        // Clique em capítulo do Modo Carreira
        document.querySelectorAll('.career-card').forEach(card => {
            card.addEventListener('click', () => {
                const chapterIdx = parseInt(card.getAttribute('data-chapter') || '0', 10);
                this.hideModals();
                this.callbacks.onStartCareerGame?.(chapterIdx);
            });
        });

        document.getElementById('btn-menu-tutorial')?.addEventListener('click', () => {
            this.showModal('tutorial');
        });

        document.getElementById('btn-menu-stats')?.addEventListener('click', () => {
            this.showModal('stats');
        });

        document.getElementById('btn-menu-custom')?.addEventListener('click', () => {
            this.showModal('custom');
        });

        document.getElementById('btn-menu-settings')?.addEventListener('click', () => {
            this.showModal('settings');
        });

        document.getElementById('btn-menu-credits')?.addEventListener('click', () => {
            this.showModal('credits');
        });

        // Fechar modais
        document.querySelectorAll('.btn-close-modal').forEach(btn => {
            btn.addEventListener('click', () => this.hideModals());
        });

        // Botão Truco em jogo
        this.btnTruco?.addEventListener('click', () => {
            this.callbacks.onCallTruco?.();
        });

        // Pausa
        this.btnPause?.addEventListener('click', () => {
            this.showModal('pause');
        });

        document.getElementById('btn-resume')?.addEventListener('click', () => {
            this.hideModals();
        });

        document.getElementById('btn-quit-to-menu')?.addEventListener('click', () => {
            this.hideModals();
            this.showScreen('menu');
        });

        // Respostas de Truco (Accept, Run, Raise)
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

        // Mão de Onze
        document.getElementById('btn-onze-accept')?.addEventListener('click', () => {
            this.hideMaoDeOnzeModal();
            this.callbacks.onRespondMaoDeOnze?.(true);
        });

        document.getElementById('btn-onze-run')?.addEventListener('click', () => {
            this.hideMaoDeOnzeModal();
            this.callbacks.onRespondMaoDeOnze?.(false);
        });

        // Botão de Nova Partida no Game Over
        document.getElementById('btn-play-again')?.addEventListener('click', () => {
            this.resultOverlay?.classList.add('hidden');
            this.callbacks.onRestart?.();
        });
    }

    showScreen(name) {
        this.currentScreen = name;
        this.hideModals();

        if (this.screenLoading) this.screenLoading.classList.add('hidden');
        if (this.screenMenu) this.screenMenu.classList.add('hidden');
        if (this.screenGame) this.screenGame.classList.add('hidden');

        if (name === 'menu' && this.screenMenu) {
            this.screenMenu.classList.remove('hidden');
        } else if (name === 'game' && this.screenGame) {
            this.screenGame.classList.remove('hidden');
        }
    }

    showModal(modalName) {
        this.hideModals();
        const modals = {
            career: this.modalCareer,
            settings: this.modalSettings,
            tutorial: this.modalTutorial,
            stats: this.modalStats,
            credits: this.modalCredits,
            custom: this.modalCustomization,
            pause: this.modalPause
        };

        const target = modals[modalName];
        if (target) {
            target.classList.remove('hidden');
        }
    }

    hideModals() {
        [
            this.modalCareer,
            this.modalSettings,
            this.modalTutorial,
            this.modalStats,
            this.modalCredits,
            this.modalCustomization,
            this.modalPause
        ].forEach(m => m?.classList.add('hidden'));
    }

    updateLoadingProgress(percent, statusText = '') {
        const bar = document.getElementById('loading-bar-fill');
        const text = document.getElementById('loading-status-text');
        if (bar) bar.style.width = `${percent}%`;
        if (text && statusText) text.textContent = statusText;
    }

    /**
     * Atualiza o placar geral
     */
    updateScores(nos, eles) {
        if (this.scoreTeam0) this.scoreTeam0.textContent = nos;
        if (this.scoreTeam1) this.scoreTeam1.textContent = eles;
    }

    /**
     * Atualiza o valor da mão (badge) e texto do botão Truco
     */
    updateHandValue(val) {
        if (this.handValueBadge) {
            this.handValueBadge.textContent = `VALE ${val} PONTO${val > 1 ? 'S' : ''}`;
            this.handValueBadge.className = 'hand-badge-pulse';
        }

        if (this.btnTruco) {
            const next = NEXT_RAISE[val];
            if (next) {
                const label = next === 3 ? 'PEDIR TRUCO!' :
                              next === 6 ? 'PEDIR SEIS!' :
                              next === 9 ? 'PEDIR NOVE!' : 'PEDIR DOZE!';
                this.btnTruco.textContent = label;
                this.btnTruco.disabled = false;
            } else {
                this.btnTruco.textContent = 'VALOR MÁXIMO (12)';
                this.btnTruco.disabled = true;
            }
        }
    }

    /**
     * Atualiza indicador de turno
     */
    updateTurnIndicator(playerName, isHuman) {
        if (!this.turnIndicator) return;
        if (isHuman) {
            this.turnIndicator.innerHTML = `<span class="turn-highlight">👉 SUA VEZ!</span> Escolha uma carta para jogar`;
            this.turnIndicator.classList.add('my-turn');
        } else {
            this.turnIndicator.innerHTML = `Vez de <span class="turn-player">${playerName}</span>...`;
            this.turnIndicator.classList.remove('my-turn');
        }
    }

    /**
     * Atualiza carta do Vira e nomes das manilhas
     */
    updateVira(viraCard, manilhaValue) {
        if (!this.viraContainer || !viraCard) return;

        const color = viraCard.getSuitColor();
        const symbol = viraCard.getSuitSymbol();

        this.viraContainer.innerHTML = `
            <div class="card-mini" style="color: ${color}">
                <div class="val">${viraCard.value}</div>
                <div class="sym">${symbol}</div>
            </div>
            <div class="vira-label">VIRA</div>
        `;

        if (this.manilhaInfo) {
            this.manilhaInfo.innerHTML = `
                Manilha: <strong class="gold-text">${manilhaValue}</strong>
                <span class="manilha-order">♣ Paus > ♥ Copas > ♠ Espadas > ♦ Ouros</span>
            `;
        }
    }

    /**
     * Renderiza as cartas da mão do jogador no HUD
     */
    updatePlayerHand(cards, canPlay, canCover, viraCard) {
        if (!this.handCardsContainer) return;
        this.handCardsContainer.innerHTML = '';

        cards.forEach((card, index) => {
            const cardEl = document.createElement('div');
            cardEl.className = 'hud-card-item';
            if (!canPlay) cardEl.classList.add('disabled');

            const isManilha = card.isManilha(viraCard);
            if (isManilha) cardEl.classList.add('is-manilha');

            const color = card.getSuitColor();
            const symbol = card.getSuitSymbol();

            cardEl.innerHTML = `
                <div class="hud-card-inner" style="color: ${color}">
                    <div class="card-top">
                        <span class="hud-card-val">${card.value}</span>
                        <span class="hud-card-sym">${symbol}</span>
                    </div>
                    <div class="card-center-sym">${symbol}</div>
                    <div class="card-bottom">
                        <span class="hud-card-val">${card.value}</span>
                        <span class="hud-card-sym">${symbol}</span>
                    </div>
                    ${isManilha ? '<div class="manilha-ribbon">MANILHA</div>' : ''}
                </div>
            `;

            // Botão para jogar coberta (se permitido)
            if (canCover) {
                const coverBtn = document.createElement('button');
                coverBtn.className = 'btn-play-covered';
                coverBtn.textContent = '🙈 Coberta';
                coverBtn.title = 'Jogar carta virada para baixo';
                coverBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (canPlay) this.callbacks.onPlayCard?.(index, true);
                });
                cardEl.appendChild(coverBtn);
            }

            // Clique na carta para jogar aberta
            cardEl.addEventListener('click', () => {
                if (canPlay) {
                    this.callbacks.onPlayCard?.(index, false);
                }
            });

            this.handCardsContainer.appendChild(cardEl);
        });
    }

    /**
     * Atualiza os marcadores de rodada (bolinhas de melhor de 3)
     */
    updateRoundMarkers(rounds) {
        if (!this.roundMarkers) return;
        this.roundMarkers.innerHTML = '';

        for (let i = 0; i < 3; i++) {
            const dot = document.createElement('div');
            dot.className = 'round-dot';

            if (rounds[i]) {
                if (rounds[i].isTie) {
                    dot.classList.add('tie');
                    dot.title = `Rodada ${i + 1}: Empate (Canga)`;
                } else if (rounds[i].winnerTeam === 0) {
                    dot.classList.add('win-nos');
                    dot.title = `Rodada ${i + 1}: Vitória Nós`;
                } else {
                    dot.classList.add('win-eles');
                    dot.title = `Rodada ${i + 1}: Vitória Eles`;
                }
            } else {
                dot.classList.add('pending');
            }

            this.roundMarkers.appendChild(dot);
        }
    }

    /**
     * Exibe o overlay dramático de Truco chamado
     */
    showTrucoCall(callerName, value, canRespond = false, nextRaiseVal = null) {
        if (!this.trucoCallOverlay) return;

        const title = value === 3 ? 'TRUUUUCO!' :
                      value === 6 ? 'SEEEEEIS!' :
                      value === 9 ? 'NOOOOVE!' : 'DOOOOZE!';

        if (this.trucoCallText) this.trucoCallText.textContent = title;
        if (this.trucoCallerName) this.trucoCallerName.textContent = `${callerName} chamou na mesa!`;

        if (this.trucoActionButtons) {
            if (canRespond) {
                this.trucoActionButtons.classList.remove('hidden');
                const raiseBtn = document.getElementById('btn-truco-raise');
                if (raiseBtn) {
                    if (nextRaiseVal) {
                        raiseBtn.textContent = `AUMENTAR (${nextRaiseVal})`;
                        raiseBtn.style.display = 'inline-block';
                    } else {
                        raiseBtn.style.display = 'none';
                    }
                }
            } else {
                this.trucoActionButtons.classList.add('hidden');
            }
        }

        this.trucoCallOverlay.classList.remove('hidden');
        this.trucoCallOverlay.classList.add('truco-shake');

        if (!canRespond) {
            setTimeout(() => this.hideTrucoOverlay(), 1600);
        }
    }

    hideTrucoOverlay() {
        if (this.trucoCallOverlay) {
            this.trucoCallOverlay.classList.add('hidden');
            this.trucoCallOverlay.classList.remove('truco-shake');
        }
    }

    /**
     * Exibe o modal de Mão de Onze
     */
    showMaoDeOnze(isHumanTeam, partnerCards = []) {
        if (!this.maoDeOnzeModal) return;

        if (isHumanTeam) {
            let partnerCardsHtml = '';
            if (partnerCards && partnerCards.length > 0) {
                partnerCardsHtml = `<div class="partner-cards-peek">
                    <p>Cartas do seu parceiro:</p>
                    <div class="cards-preview-row">
                        ${partnerCards.map(c => `<span style="color:${c.getSuitColor()}">${c.value}${c.getSuitSymbol()}</span>`).join(' ')}
                    </div>
                </div>`;
            }

            if (this.maoDeOnzeDesc) {
                this.maoDeOnzeDesc.innerHTML = `
                    Sua dupla atingiu <strong>11 pontos</strong>!<br>
                    Vocês podem ver as cartas e decidir se jogam valendo 3 pontos ou correm cedendo 1 ponto.
                    ${partnerCardsHtml}
                `;
            }
            this.maoDeOnzeModal.classList.remove('hidden');
        } else {
            this.showToast('Os adversários estão decidindo a Mão de Onze...', 'info');
        }
    }

    hideMaoDeOnzeModal() {
        if (this.maoDeOnzeModal) this.maoDeOnzeModal.classList.add('hidden');
    }

    /**
     * Balão de fala de personagem
     */
    showSpeechBubble(characterName, text) {
        if (!this.speechBubble) return;

        this.speechBubble.innerHTML = `<strong>${characterName}:</strong> "${text}"`;
        this.speechBubble.classList.remove('hidden');
        this.speechBubble.classList.add('bubble-pop');

        clearTimeout(this.speechTimeout);
        this.speechTimeout = setTimeout(() => {
            this.speechBubble.classList.add('hidden');
            this.speechBubble.classList.remove('bubble-pop');
        }, 3200);
    }

    /**
     * Exibe notificação rápida Toast
     */
    showToast(message, type = 'info') {
        let toastContainer = document.getElementById('toast-container');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.id = 'toast-container';
            document.body.appendChild(toastContainer);
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('fade-out');
            setTimeout(() => toast.remove(), 400);
        }, 2500);
    }

    /**
     * Exibe tela de fim de jogo (Vitória ou Derrota)
     */
    showGameOver(won, finalScore0, finalScore1) {
        if (!this.resultOverlay) return;

        if (this.resultTitle) {
            this.resultTitle.textContent = won ? '🎉 VITÓRIA ESPETACULAR!' : '💀 DERROTA!';
            this.resultTitle.className = won ? 'gold-glow' : 'red-glow';
        }

        if (this.resultSubtitle) {
            this.resultSubtitle.textContent = won
                ? `Parabéns! Sua dupla venceu por ${finalScore0} a ${finalScore1}. Você domina essa mesa!`
                : `Não foi dessa vez. Eles venceram por ${finalScore1} a ${finalScore0}. Embaralhe e tente de novo!`;
        }

        this.resultOverlay.classList.remove('hidden');
    }
}
