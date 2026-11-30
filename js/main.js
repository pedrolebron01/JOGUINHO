/**
 * TRUCO BRASIL — REIS DA MESA
 * js/main.js — Ponto de Entrada, Cena 3D, Iluminação e Loop de Renderização
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { UISystem } from './ui.js';
import { AudioSystem } from './audio.js';
import { AnimationSystem } from './animations.js';
import { CareerManager, CHAPTERS } from './career.js';
import { CharacterBuilder, CHARACTERS } from './characters.js';
import { GameController } from './game.js';

export class TrucoApp {
    constructor() {
        this.container = document.getElementById('canvas-container');
        this.clock = new THREE.Clock();

        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;

        this.ui = null;
        this.audio = null;
        this.anim = null;
        this.career = null;
        this.game = null;

        this.isMenuCinematic = true;
        this.menuCameraAngle = 0;

        this.init();
    }

    async init() {
        this.ui = new UISystem();
        this.audio = new AudioSystem();
        this.career = new CareerManager();

        this.ui.updateLoadingProgress(25, 'Carregando motor 3D...');
        this.setupThreeScene();

        this.ui.updateLoadingProgress(55, 'Construindo o boteco brasileiro...');
        this.setupEnvironment();

        this.ui.updateLoadingProgress(75, 'Sentando os jogadores na mesa...');
        this.anim = new AnimationSystem(this.scene);
        this.setupCharacters();

        this.ui.updateLoadingProgress(90, 'Inicializando regras e baralho...');
        this.game = new GameController(this.scene, this.ui, this.audio, this.anim, this.career);
        this.game.characterMeshes = this.characterMeshes;

        this.setupMenuInteractions();
        this.setupUserAudioUnlock();

        this.ui.updateLoadingProgress(100, 'Tudo pronto! Bem-vindo ao Truco Brasil!');
        setTimeout(() => {
            this.ui.showScreen('menu');
            this.audio.startAmbientMusic();
        }, 500);

        window.addEventListener('resize', () => this.onWindowResize());
        this.animate();
    }

    setupThreeScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a120b); // Tom aconchegante escuro
        this.scene.fog = new THREE.FogExp2(0x1a120b, 0.12);

        this.camera = new THREE.PerspectiveCamera(
            50,
            window.innerWidth / window.innerHeight,
            0.1,
            50
        );
        this.camera.position.set(0, 2.2, 2.2);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.15;

        this.container.appendChild(this.renderer.domElement);

        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxPolarAngle = Math.PI / 2 - 0.05; // Não passa do chão
        this.controls.minDistance = 1.0;
        this.controls.maxDistance = 5.0;
        this.controls.target.set(0, 0.78, 0); // Foco no topo da mesa
    }

    setupEnvironment() {
        // 1. Iluminação Cinematográfica de Boteco
        // Luz ambiente quente e suave
        const ambientLight = new THREE.AmbientLight(0xffecd2, 0.6);
        this.scene.add(ambientLight);

        // Spotlights em cima da mesa (luminária pendente de bar)
        const tableSpot = new THREE.SpotLight(0xfff3e0, 2.8);
        tableSpot.position.set(0, 3.2, 0);
        tableSpot.angle = Math.PI / 3.8;
        tableSpot.penumbra = 0.5;
        tableSpot.decay = 1.5;
        tableSpot.distance = 7;
        tableSpot.castShadow = true;
        tableSpot.shadow.mapSize.width = 1024;
        tableSpot.shadow.mapSize.height = 1024;
        tableSpot.shadow.bias = -0.001;
        this.scene.add(tableSpot);

        // Luz pontual quente simulando a lâmpada visível
        const lampBulb = new THREE.PointLight(0xffb74d, 1.2, 4);
        lampBulb.position.set(0, 2.4, 0);
        this.scene.add(lampBulb);

        // Modelo da cúpula da luminária pendente
        const lampDomeGeo = new THREE.ConeGeometry(0.35, 0.2, 16, 1, true);
        const lampMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.4, side: THREE.DoubleSide });
        const lampMesh = new THREE.Mesh(lampDomeGeo, lampMat);
        lampMesh.position.set(0, 2.5, 0);
        this.scene.add(lampMesh);

        // 2. Chão de Madeira / Ladrilho
        const floorGeo = new THREE.PlaneGeometry(16, 16);
        const floorMat = new THREE.MeshStandardMaterial({
            color: 0x3e2723,
            roughness: 0.85,
            metalness: 0.05
        });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = 0;
        floor.receiveShadow = true;
        this.scene.add(floor);

        // 3. Paredes do Boteco
        const wallMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
        const backWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), wallMat);
        backWall.position.set(0, 4, -5);
        this.scene.add(backWall);

        // Lousa com cardápio de boteco tradicional
        this.setupBotecoMenuBoard();

        // 4. Mesa Redonda de Madeira Nobre para Truco
        this.setupTrucoTable();
    }

    setupTrucoTable() {
        const tableGroup = new THREE.Group();

        // Tampo da mesa (Cilindro com chanfro)
        const tableTopGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.06, 32);
        const woodMat = new THREE.MeshStandardMaterial({
            color: 0x5c3818, // Madeira mogno
            roughness: 0.35,
            metalness: 0.08
        });
        const tableTop = new THREE.Mesh(tableTopGeo, woodMat);
        tableTop.position.y = 0.75;
        tableTop.castShadow = true;
        tableTop.receiveShadow = true;
        tableGroup.add(tableTop);

        // Feltro verde central clássico de cartas
        const feltGeo = new THREE.CylinderGeometry(0.82, 0.82, 0.005, 32);
        const feltMat = new THREE.MeshStandardMaterial({
            color: 0x1b5e20, // Verde feltro de cartas
            roughness: 0.9
        });
        const felt = new THREE.Mesh(feltGeo, feltMat);
        felt.position.y = 0.781;
        felt.receiveShadow = true;
        tableGroup.add(felt);

        // Perna central torneada da mesa
        const legGeo = new THREE.CylinderGeometry(0.12, 0.16, 0.74, 16);
        const legMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.6 });
        const leg = new THREE.Mesh(legGeo, legMat);
        leg.position.y = 0.37;
        leg.castShadow = true;
        tableGroup.add(leg);

        // Base da mesa com 4 apoios
        const baseGeo = new THREE.CylinderGeometry(0.48, 0.54, 0.05, 16);
        const base = new THREE.Mesh(baseGeo, legMat);
        base.position.y = 0.025;
        base.receiveShadow = true;
        tableGroup.add(base);

        // Copo americano de cerveja na mesa para realismo
        this.setupBotecoProps(tableGroup);

        this.scene.add(tableGroup);
    }

    setupBotecoProps(tableGroup) {
        // Copo americano com cerveja
        const glassGeo = new THREE.CylinderGeometry(0.04, 0.03, 0.09, 12);
        const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0xffcc00,
            roughness: 0.1,
            transmission: 0.85,
            opacity: 1,
            transparent: true
        });
        const glass = new THREE.Mesh(glassGeo, glassMat);
        glass.position.set(0.65, 0.83, 0.35);
        glass.castShadow = true;
        tableGroup.add(glass);

        // Garrafa de cerveja escura
        const bottleGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.22, 12);
        const bottleMat = new THREE.MeshStandardMaterial({ color: 0x2e1503, roughness: 0.2 });
        const bottle = new THREE.Mesh(bottleGeo, bottleMat);
        bottle.position.set(0.72, 0.89, 0.45);
        bottle.castShadow = true;
        tableGroup.add(bottle);
    }

    setupBotecoMenuBoard() {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#1e272e';
        ctx.fillRect(0, 0, 512, 256);

        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 8;
        ctx.strokeRect(8, 8, 496, 240);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🍻 BOTECO DO SEU ZÉ 🍻', 256, 45);

        ctx.fillStyle = '#ffd54f';
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('• Torresmo com Limão ........ R$ 12,00', 40, 95);
        ctx.fillText('• Cerveja Estupidamente Gelada .. R$ 9,00', 40, 135);
        ctx.fillText('• Pastelzinho de Carne ........ R$ 10,00', 40, 175);
        ctx.fillText('• Perdedor do Truco paga a rodada!', 40, 220);

        const tex = new THREE.CanvasTexture(canvas);
        const boardGeo = new THREE.PlaneGeometry(2.4, 1.2);
        const boardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 });
        const board = new THREE.Mesh(boardGeo, boardMat);
        board.position.set(0, 2.6, -4.9);
        this.scene.add(board);
    }

    setupCharacters() {
        this.characterMeshes = [];

        // 4 posições ao redor da mesa:
        // P0 (Humano): Sul (z = 1.15)
        // P1 (Bot 1): Leste (x = 1.15)
        // P2 (Parceiro): Norte (z = -1.15)
        // P3 (Bot 2): Oeste (x = -1.15)
        const seatConfigs = [
            { pos: new THREE.Vector3(0, 0, 1.15), rotY: 0, charData: CHARACTERS[2] }, // Humano
            { pos: new THREE.Vector3(1.15, 0, 0), rotY: -Math.PI / 2, charData: CHARACTERS[0] }, // Zé Malandro
            { pos: new THREE.Vector3(0, 0, -1.15), rotY: Math.PI, charData: CHARACTERS[5] }, // Compadre João
            { pos: new THREE.Vector3(-1.15, 0, 0), rotY: Math.PI / 2, charData: CHARACTERS[1] } // Dona Maria
        ];

        seatConfigs.forEach((cfg, idx) => {
            const mesh = CharacterBuilder.createCharacterMesh(cfg.charData);
            mesh.position.copy(cfg.pos);
            mesh.rotation.y = cfg.rotY;
            mesh.userData.originalRotation = cfg.rotY;

            this.scene.add(mesh);
            this.characterMeshes.push(mesh);
            this.anim.registerCharacter(mesh);
        });
    }

    setupMenuInteractions() {
        this.ui.callbacks.onStartQuickGame = () => {
            this.startQuickMatch();
        };

        this.ui.callbacks.onStartCareerGame = (chapterOrIdx) => {
            const chapter = typeof chapterOrIdx === 'number' ? (CHAPTERS[chapterOrIdx] || CHAPTERS[0]) : chapterOrIdx;
            this.startCareerMatch(chapter);
        };
    }

    startQuickMatch() {
        this.isMenuCinematic = false;
        this.ui.showScreen('game');

        // Transição de câmera suave do menu para visão de jogador
        this.anim.tween({
            from: 0,
            to: 1,
            duration: 1.2,
            onUpdate: (t) => {
                this.camera.position.lerp(new THREE.Vector3(0, 1.75, 1.55), t * 0.1);
                this.controls.target.set(0, 0.78, 0);
            },
            onComplete: () => {
                this.game.startNewGame();
            }
        });
    }

    startCareerMatch(chapter) {
        this.isMenuCinematic = false;
        this.ui.showScreen('game');
        this.game.configureCareerMatch(chapter);
        this.game.startNewGame();
    }

    setupUserAudioUnlock() {
        const unlock = () => {
            this.audio.init();
            window.removeEventListener('click', unlock);
            window.removeEventListener('keydown', unlock);
            window.removeEventListener('touchstart', unlock);
        };

        window.addEventListener('click', unlock);
        window.addEventListener('keydown', unlock);
        window.addEventListener('touchstart', unlock);
    }

    onWindowResize() {
        if (!this.camera || !this.renderer) return;
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const delta = Math.min(this.clock.getDelta(), 0.1);

        // Câmera orbital cinematográfica lenta durante o Menu Principal
        if (this.isMenuCinematic) {
            this.menuCameraAngle += delta * 0.12;
            const radius = 2.4;
            this.camera.position.x = Math.sin(this.menuCameraAngle) * radius;
            this.camera.position.z = Math.cos(this.menuCameraAngle) * radius;
            this.camera.position.y = 1.9 + Math.sin(this.menuCameraAngle * 0.5) * 0.15;
            this.camera.lookAt(0, 0.78, 0);
        } else {
            this.controls.update();
        }

        if (this.anim) {
            this.anim.update(delta);
        }

        this.renderer.render(this.scene, this.camera);
    }
}

// Inicializa o jogo quando a página estiver carregada
window.addEventListener('DOMContentLoaded', () => {
    window.trucoApp = new TrucoApp();
});
