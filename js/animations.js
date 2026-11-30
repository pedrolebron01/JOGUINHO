/**
 * TRUCO BRASIL — REIS DA MESA
 * js/animations.js — Motor de Animações Cinemáticas, Procedurais e Partículas
 */

import * as THREE from 'three';

export const Easing = {
    linear: t => t,
    easeInQuad: t => t * t,
    easeOutQuad: t => t * (2 - t),
    easeInOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
    easeOutCubic: t => (--t) * t * t + 1,
    easeInOutCubic: t => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
    easeOutBack: t => {
        const s = 1.70158;
        return (t = t - 1) * t * ((s + 1) * t + s) + 1;
    },
    easeOutBounce: t => {
        if (t < (1 / 2.75)) {
            return 7.5625 * t * t;
        } else if (t < (2 / 2.75)) {
            return 7.5625 * (t -= (1.5 / 2.75)) * t + 0.75;
        } else if (t < (2.5 / 2.75)) {
            return 7.5625 * (t -= (2.25 / 2.75)) * t + 0.9375;
        } else {
            return 7.5625 * (t -= (2.625 / 2.75)) * t + 0.984375;
        }
    }
};

export class AnimationSystem {
    constructor(scene) {
        this.scene = scene;
        this.activeTweens = [];
        this.particles = [];
        this.characters = [];
        this.time = 0;
    }

    /**
     * Sistema de interpolação Tween integrado
     */
    tween({
        from,
        to,
        duration = 0.5,
        delay = 0,
        easing = Easing.easeOutQuad,
        onUpdate,
        onComplete
    }) {
        const tweenObj = {
            from,
            to,
            duration,
            delay,
            elapsed: 0,
            easing,
            onUpdate,
            onComplete,
            done: false
        };
        this.activeTweens.push(tweenObj);
        return tweenObj;
    }

    registerCharacter(characterMesh) {
        if (characterMesh && !this.characters.includes(characterMesh)) {
            this.characters.push(characterMesh);
        }
    }

    /**
     * Animação: Jogador joga uma carta na mesa com arco e deslize natural
     */
    animateCardPlay(cardMesh, targetPos, targetRotY = 0, onComplete = null) {
        if (!cardMesh) return;

        const startPos = cardMesh.position.clone();
        const startRot = cardMesh.rotation.clone();

        // Elevação intermediária do arco
        const midY = Math.max(startPos.y, targetPos.y) + 0.18;

        this.tween({
            from: 0,
            to: 1,
            duration: 0.42,
            easing: Easing.easeOutCubic,
            onUpdate: (t) => {
                // Interpolação X e Z linear com suavização
                cardMesh.position.x = THREE.MathUtils.lerp(startPos.x, targetPos.x, t);
                cardMesh.position.z = THREE.MathUtils.lerp(startPos.z, targetPos.z, t);

                // Arco parabólico na altura Y
                const parabola = 4 * t * (1 - t);
                cardMesh.position.y = THREE.MathUtils.lerp(startPos.y, targetPos.y, t) + parabola * (midY - targetPos.y);

                // Rotações naturais durante o arremesso
                cardMesh.rotation.y = THREE.MathUtils.lerp(startRot.y, targetRotY, t);
                cardMesh.rotation.x = THREE.MathUtils.lerp(startRot.x, Math.PI / 2, t);
                cardMesh.rotation.z = THREE.MathUtils.lerp(startRot.z, (Math.random() - 0.5) * 0.15, t);
            },
            onComplete: () => {
                if (onComplete) onComplete();
            }
        });
    }

    /**
     * Animação: Distribuição de carta do maço para a mão
     */
    animateCardDeal(cardMesh, fromPos, targetPos, targetRot, delay = 0, onComplete = null) {
        if (!cardMesh) return;

        cardMesh.position.copy(fromPos);
        cardMesh.rotation.set(Math.PI / 2, 0, 0);

        this.tween({
            from: 0,
            to: 1,
            duration: 0.38,
            delay,
            easing: Easing.easeOutQuad,
            onUpdate: (t) => {
                cardMesh.position.lerpVectors(fromPos, targetPos, t);
                cardMesh.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, targetRot.x, t);
                cardMesh.rotation.y = THREE.MathUtils.lerp(0, targetRot.y, t);
                cardMesh.rotation.z = THREE.MathUtils.lerp(0, targetRot.z, t);
            },
            onComplete: () => {
                if (onComplete) onComplete();
            }
        });
    }

    /**
     * Animação: Bater a mão com tudo na mesa ao pedir TRUCO!
     */
    animateCharacterSlapTable(charMesh) {
        if (!charMesh || !charMesh.userData.armRight) return;

        const arm = charMesh.userData.armRight;
        const originalRotX = arm.rotation.x;
        const originalPosY = arm.position.y;

        // 1. Levanta o braço bem alto com entusiasmo
        this.tween({
            from: 0,
            to: 1,
            duration: 0.18,
            easing: Easing.easeOutQuad,
            onUpdate: (t) => {
                arm.rotation.x = THREE.MathUtils.lerp(originalRotX, 0.8, t);
                arm.position.y = THREE.MathUtils.lerp(originalPosY, originalPosY + 0.15, t);
            },
            onComplete: () => {
                // 2. Desce o braço com impacto na mesa
                this.tween({
                    from: 0,
                    to: 1,
                    duration: 0.12,
                    easing: Easing.easeInQuad,
                    onUpdate: (t) => {
                        arm.rotation.x = THREE.MathUtils.lerp(0.8, -0.4, t);
                        arm.position.y = THREE.MathUtils.lerp(originalPosY + 0.15, originalPosY - 0.05, t);
                    },
                    onComplete: () => {
                        // Impacto: cria pequenas partículas no ponto de batida
                        this.createImpactSparks(arm.position);

                        // 3. Retorna à postura relaxada
                        this.tween({
                            from: 0,
                            to: 1,
                            duration: 0.35,
                            easing: Easing.easeOutQuad,
                            onUpdate: (t) => {
                                arm.rotation.x = THREE.MathUtils.lerp(-0.4, originalRotX, t);
                                arm.position.y = THREE.MathUtils.lerp(originalPosY - 0.05, originalPosY, t);
                            }
                        });
                    }
                });
            }
        });
    }

    /**
     * Animação: Comemoração de vitória
     */
    animateCharacterCelebrate(charMesh) {
        if (!charMesh) return;
        const head = charMesh.userData.head;
        const armL = charMesh.userData.armLeft;
        const armR = charMesh.userData.armRight;

        if (armL && armR) {
            this.tween({
                from: 0,
                to: 1,
                duration: 0.4,
                easing: Easing.easeOutBack,
                onUpdate: (t) => {
                    armL.rotation.x = THREE.MathUtils.lerp(0, 1.2, t);
                    armR.rotation.x = THREE.MathUtils.lerp(0, 1.2, t);
                    if (head) head.rotation.x = THREE.MathUtils.lerp(0, -0.3, t);
                },
                onComplete: () => {
                    setTimeout(() => {
                        this.tween({
                            from: 1,
                            to: 0,
                            duration: 0.5,
                            easing: Easing.easeInOutQuad,
                            onUpdate: (t) => {
                                armL.rotation.x = THREE.MathUtils.lerp(0, 1.2, t);
                                armR.rotation.x = THREE.MathUtils.lerp(0, 1.2, t);
                                if (head) head.rotation.x = THREE.MathUtils.lerp(0, -0.3, t);
                            }
                        });
                    }, 1200);
                }
            });
        }
    }

    /**
     * Explosão de confetes em 3D para celebração de vitória
     */
    createConfetti(origin = new THREE.Vector3(0, 1.2, 0), count = 60) {
        const colors = [0xffd700, 0x00c853, 0x2979ff, 0xff1744, 0xff9100];
        const confettiGeo = new THREE.PlaneGeometry(0.03, 0.03);

        for (let i = 0; i < count; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: colors[Math.floor(Math.random() * colors.length)],
                side: THREE.DoubleSide
            });
            const p = new THREE.Mesh(confettiGeo, mat);
            p.position.copy(origin);
            p.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);

            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 2.2,
                Math.random() * 2.5 + 1.2,
                (Math.random() - 0.5) * 2.2
            );

            this.scene.add(p);

            this.particles.push({
                mesh: p,
                velocity,
                rotVelocity: new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0),
                life: 1.0,
                decay: 0.35 + Math.random() * 0.2
            });
        }
    }

    /**
     * Faíscas/Partículas de impacto ao bater na mesa
     */
    createImpactSparks(position) {
        const sparkGeo = new THREE.SphereGeometry(0.008, 4, 4);
        const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffe082 });

        for (let i = 0; i < 15; i++) {
            const spark = new THREE.Mesh(sparkGeo, sparkMat);
            spark.position.set(position.x, 0.78, position.z);

            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 1.5,
                Math.random() * 1.0 + 0.4,
                (Math.random() - 0.5) * 1.5
            );

            this.scene.add(spark);
            this.particles.push({
                mesh: spark,
                velocity,
                life: 1.0,
                decay: 2.2
            });
        }
    }

    /**
     * Atualização do loop de animação
     */
    update(deltaTime) {
        this.time += deltaTime;

        // 1. Atualiza Tweens ativos
        for (let i = this.activeTweens.length - 1; i >= 0; i--) {
            const tw = this.activeTweens[i];
            if (tw.delay > 0) {
                tw.delay -= deltaTime;
                continue;
            }

            tw.elapsed += deltaTime;
            const progress = Math.min(1, tw.elapsed / tw.duration);
            const eased = tw.easing(progress);
            const val = THREE.MathUtils.lerp(tw.from, tw.to, eased);

            if (tw.onUpdate) tw.onUpdate(val, progress);

            if (progress >= 1) {
                if (tw.onComplete) tw.onComplete();
                this.activeTweens.splice(i, 1);
            }
        }

        // 2. Atualiza Partículas
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= p.decay * deltaTime;

            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                p.mesh.geometry.dispose();
                if (p.mesh.material) p.mesh.material.dispose();
                this.particles.splice(i, 1);
                continue;
            }

            p.velocity.y -= 3.8 * deltaTime; // Gravidade
            p.mesh.position.addScaledVector(p.velocity, deltaTime);

            if (p.rotVelocity) {
                p.mesh.rotation.x += p.rotVelocity.x * deltaTime;
                p.mesh.rotation.y += p.rotVelocity.y * deltaTime;
            }

            if (p.mesh.material.opacity !== undefined) {
                p.mesh.material.opacity = p.life;
            }
        }

        // 3. Animação Idle dos Personagens (Respiração e micro-movimentos)
        for (const char of this.characters) {
            if (char.userData) {
                // Respiração suave no peito
                const breath = Math.sin(this.time * 2.0 + char.position.x * 2) * 0.015;
                if (char.userData.torso) {
                    char.userData.torso.scale.set(1 + breath, 1, 1 + breath);
                }

                // Leve inclinação natural da cabeça
                if (char.userData.head) {
                    char.userData.head.rotation.y = Math.sin(this.time * 0.8 + char.position.z) * 0.08;
                    char.userData.head.rotation.z = Math.cos(this.time * 0.6 + char.position.x) * 0.04;
                }
            }
        }
    }
}
