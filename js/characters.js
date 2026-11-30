/**
 * TRUCO BRASIL — REIS DA MESA
 * js/characters.js — Modelos 3D Estilizados de Personagens Brasileiros
 */

import * as THREE from 'three';

export const CHARACTERS = [
    {
        id: 'ze_malandro',
        name: 'Zé Malandro',
        title: 'O Blefador da Lapa',
        bio: 'Veterano das mesas de boteco do Rio e de SP. O terror dos adversários quando bate a mão na mesa gritando truco.',
        personality: 'agressivo',
        difficulty: 'intermediario',
        skinColor: 0x8d5524,
        shirtColor: 0xb71c1c, // Vermelho malandro
        hatType: 'boina',
        hatColor: 0x212121,
        voicePitch: 0.95,
        voiceRate: 1.15
    },
    {
        id: 'dona_maria',
        name: 'Dona Maria',
        title: 'A Rainha da Mooca',
        bio: 'Joga truco há mais de 40 anos nos almoços de domingo. Não gasta manilha à toa e lê o adversário pelo olhar.',
        personality: 'conservador',
        difficulty: 'avancado',
        skinColor: 0xe0ac69,
        shirtColor: 0x2e7d32, // Verde esmeralda
        hatType: 'lenco',
        hatColor: 0xf5f5f5,
        voicePitch: 1.25,
        voiceRate: 1.0
    },
    {
        id: 'pedrinho',
        name: 'Pedrinho',
        title: 'O Prodígio Universitário',
        bio: 'Aprendeu truco nos intervalos da faculdade. Calcula as probabilidades de cabeça e arrisca na hora certa.',
        personality: 'equilibrado',
        difficulty: 'intermediario',
        skinColor: 0xf1c27d,
        shirtColor: 0x1565c0, // Azul universitário
        hatType: 'bone',
        hatColor: 0xffb300,
        voicePitch: 1.1,
        voiceRate: 1.1
    },
    {
        id: 'seu_antonio',
        name: 'Seu Antônio',
        title: 'O Sábio de Piracicaba',
        bio: 'Fazendeiro do interior que nunca perdeu uma mão de onze na vida. Truca rindo e faz qualquer um correr.',
        personality: 'conservador',
        difficulty: 'lendario',
        skinColor: 0xc68642,
        shirtColor: 0x5d4037, // Marrom terra
        hatType: 'palha',
        hatColor: 0xd7ccc8,
        voicePitch: 0.8,
        voiceRate: 0.95
    },
    {
        id: 'bia_silva',
        name: 'Bia da Silva',
        title: 'A Fera de Osasco',
        bio: 'Não leva desaforo pra casa. Se você pedir truco, ela pede seis antes mesmo de você terminar a palavra.',
        personality: 'agressivo',
        difficulty: 'avancado',
        skinColor: 0x8d5524,
        shirtColor: 0x6a1b9a, // Roxo vibrante
        hatType: 'bandana',
        hatColor: 0xffeb3b,
        voicePitch: 1.15,
        voiceRate: 1.2
    },
    {
        id: 'compadre_joao',
        name: 'Compadre João',
        title: 'O Parceiro de Ouro',
        bio: 'O melhor parceiro que alguém poderia pedir na mesa. Guarda carta boa pro final e sabe a hora de apoiar.',
        personality: 'equilibrado',
        difficulty: 'iniciante',
        skinColor: 0xffdbac,
        shirtColor: 0xef6c00, // Laranja caloroso
        hatType: 'feltro',
        hatColor: 0x3e2723,
        voicePitch: 0.9,
        voiceRate: 1.05
    },
    {
        id: 'rafa_samba',
        name: 'Rafa do Samba',
        title: 'O Mestre da Cadência',
        bio: 'Joga truco batucando na caixa de fósforos. Totalmente imprevisível: truca com 4 de ouros ou corre com o Zap!',
        personality: 'imprevisivel',
        difficulty: 'avancado',
        skinColor: 0x5c3818,
        shirtColor: 0xfbc02d, // Amarelo Brasil
        hatType: 'panama',
        hatColor: 0xffffff,
        voicePitch: 1.05,
        voiceRate: 1.15
    },
    {
        id: 'mestre_zeca',
        name: 'Mestre Zeca',
        title: 'A Lenda das Quatro Manilhas',
        bio: 'O maior campeão do Truco Brasil. Sua presença na mesa impõe respeito e silêncio. Um verdadeiro Rei da Mesa.',
        personality: 'equilibrado',
        difficulty: 'lendario',
        skinColor: 0x7c4d28,
        shirtColor: 0x212121, // Preto nobre com dourado
        hatType: 'couro',
        hatColor: 0x4e342e,
        voicePitch: 0.75,
        voiceRate: 0.9
    }
];

export class CharacterBuilder {
    /**
     * Constrói uma malha 3D estilizada e de alta fidelidade para o personagem
     */
    static createCharacterMesh(characterData) {
        const root = new THREE.Group();
        root.name = `character_${characterData.id}`;

        const skinMat = new THREE.MeshStandardMaterial({
            color: characterData.skinColor,
            roughness: 0.6,
            metalness: 0.05
        });

        const shirtMat = new THREE.MeshStandardMaterial({
            color: characterData.shirtColor,
            roughness: 0.7,
            metalness: 0.1
        });

        const pantsMat = new THREE.MeshStandardMaterial({
            color: 0x263238, // Jeans escuro
            roughness: 0.8
        });

        // 1. Torso / Tronco robusto e proporcional
        const torsoGeo = new THREE.CylinderGeometry(0.24, 0.20, 0.48, 16);
        const torso = new THREE.Mesh(torsoGeo, shirtMat);
        torso.position.y = 0.58;
        torso.castShadow = true;
        torso.receiveShadow = true;
        root.add(torso);

        // Gola da camisa
        const collarGeo = new THREE.TorusGeometry(0.12, 0.03, 8, 16);
        const collar = new THREE.Mesh(collarGeo, shirtMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.82;
        root.add(collar);

        // 2. Pescoço
        const neckGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.12, 12);
        const neck = new THREE.Mesh(neckGeo, skinMat);
        neck.position.y = 0.84;
        root.add(neck);

        // 3. Cabeça Estilizada (Grupo para rotação e animação)
        const headGroup = new THREE.Group();
        headGroup.position.y = 0.98;

        const headGeo = new THREE.SphereGeometry(0.16, 20, 20);
        headGeo.scale(1, 1.15, 1.05);
        const head = new THREE.Mesh(headGeo, skinMat);
        head.castShadow = true;
        headGroup.add(head);

        // Nariz
        const noseGeo = new THREE.ConeGeometry(0.03, 0.07, 8);
        const nose = new THREE.Mesh(noseGeo, skinMat);
        nose.rotation.x = Math.PI / 2;
        nose.position.set(0, 0, 0.17);
        headGroup.add(nose);

        // Olhos expressivos
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x212121 });
        const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

        [-0.06, 0.06].forEach(xOffset => {
            const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), eyeWhiteMat);
            eyeWhite.scale.set(1, 0.6, 0.5);
            eyeWhite.position.set(xOffset, 0.03, 0.14);

            const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
            pupil.position.set(xOffset, 0.03, 0.16);

            headGroup.add(eyeWhite);
            headGroup.add(pupil);
        });

        // Chapéu ou Cabelo
        const hatMat = new THREE.MeshStandardMaterial({
            color: characterData.hatColor || 0x212121,
            roughness: 0.8
        });

        if (characterData.hatType === 'boina') {
            const boinaGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.08, 16);
            const boina = new THREE.Mesh(boinaGeo, hatMat);
            boina.position.set(0, 0.14, -0.02);
            boina.rotation.z = -0.15;
            headGroup.add(boina);
        } else if (characterData.hatType === 'bone') {
            const capDome = new THREE.SphereGeometry(0.17, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
            const cap = new THREE.Mesh(capDome, hatMat);
            cap.position.y = 0.08;

            const visorGeo = new THREE.BoxGeometry(0.16, 0.02, 0.14);
            const visor = new THREE.Mesh(visorGeo, hatMat);
            visor.position.set(0, 0.08, -0.18); // Boné virado pra trás
            headGroup.add(cap);
            headGroup.add(visor);
        } else if (characterData.hatType === 'palha') {
            const hatBrim = new THREE.CylinderGeometry(0.32, 0.32, 0.02, 24);
            const hatCrown = new THREE.CylinderGeometry(0.17, 0.18, 0.12, 20);
            const brim = new THREE.Mesh(hatBrim, hatMat);
            const crown = new THREE.Mesh(hatCrown, hatMat);
            brim.position.y = 0.11;
            crown.position.y = 0.17;
            headGroup.add(brim);
            headGroup.add(crown);
        } else {
            // Chapéu tradicional / couro / panamá
            const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 20), hatMat);
            const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.10, 20), hatMat);
            brim.position.y = 0.12;
            crown.position.y = 0.17;
            headGroup.add(brim);
            headGroup.add(crown);
        }

        root.add(headGroup);

        // 4. Braços e Mãos pousados na mesa
        // Braço Esquerdo
        const armLeftGroup = new THREE.Group();
        armLeftGroup.position.set(-0.25, 0.72, 0.05);

        const upperArmGeo = new THREE.CylinderGeometry(0.06, 0.055, 0.26, 12);
        const upperArmL = new THREE.Mesh(upperArmGeo, shirtMat);
        upperArmL.position.y = -0.12;
        upperArmL.rotation.z = 0.4;
        upperArmL.rotation.x = -0.5;
        armLeftGroup.add(upperArmL);

        const forearmGeo = new THREE.CylinderGeometry(0.05, 0.045, 0.24, 12);
        const forearmL = new THREE.Mesh(forearmGeo, skinMat);
        forearmL.position.set(-0.06, -0.22, 0.15);
        forearmL.rotation.x = -1.3;
        forearmL.rotation.z = -0.2;
        armLeftGroup.add(forearmL);

        // Mão esquerda
        const handGeo = new THREE.SphereGeometry(0.05, 8, 8);
        handGeo.scale(1, 0.6, 1.2);
        const handL = new THREE.Mesh(handGeo, skinMat);
        handL.position.set(-0.06, -0.24, 0.28);
        armLeftGroup.add(handL);

        root.add(armLeftGroup);

        // Braço Direito (braço de jogar cartas e bater na mesa)
        const armRightGroup = new THREE.Group();
        armRightGroup.position.set(0.25, 0.72, 0.05);

        const upperArmR = new THREE.Mesh(upperArmGeo, shirtMat);
        upperArmR.position.y = -0.12;
        upperArmR.rotation.z = -0.4;
        upperArmR.rotation.x = -0.5;
        armRightGroup.add(upperArmR);

        const forearmR = new THREE.Mesh(forearmGeo, skinMat);
        forearmR.position.set(0.06, -0.22, 0.15);
        forearmR.rotation.x = -1.3;
        forearmR.rotation.z = 0.2;
        armRightGroup.add(forearmR);

        const handR = new THREE.Mesh(handGeo, skinMat);
        handR.position.set(0.06, -0.24, 0.28);
        armRightGroup.add(handR);

        root.add(armRightGroup);

        // 5. Pernas Sentadas e Cadeira
        const legsGeo = new THREE.BoxGeometry(0.38, 0.35, 0.38);
        const legs = new THREE.Mesh(legsGeo, pantsMat);
        legs.position.set(0, 0.22, 0.05);
        root.add(legs);

        // Banco de madeira tradicional de boteco
        const stoolMat = new THREE.MeshStandardMaterial({ color: 0x4a2c11, roughness: 0.8 });
        const seatGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16);
        const seat = new THREE.Mesh(seatGeo, stoolMat);
        seat.position.set(0, 0.02, 0.05);
        root.add(seat);

        // Referências internas para o sistema de animação
        root.userData = {
            id: characterData.id,
            head: headGroup,
            armLeft: armLeftGroup,
            armRight: armRightGroup,
            handRight: handR,
            torso: torso,
            initialY: root.position.y,
            originalRotation: 0
        };

        return root;
    }
}
