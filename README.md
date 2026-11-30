# TRUCO BRASIL — REIS DA MESA 👑♠

**Jogo de Truco Paulista 3D completo, moderno, interativo e altamente imersivo, executado diretamente no navegador.**

Desenvolvido com tecnologias modernas da web (HTML5, CSS3, JavaScript ES Modules e Three.js), o jogo recria a atmosfera autêntica dos botecos brasileiros com personagens estilizados, iluminação cinematográfica, regras oficiais do Truco Paulista, inteligência artificial com falas originais em português e áudio procedural.

---

## 🎮 Características Principais

1. **Motor 3D Imersivo (Three.js)**:
   - Mesa redonda clássica de madeira mogno com feltro verde.
   - Iluminação cinematográfica com luminária pendente, sombras suaves e reflexos.
   - Adereços autênticos de boteco: copo americano, garrafa de cerveja e lousa com cardápio.
   - Cartas tridimensionais com física e rotações realistas no arremesso.

2. **Personagens Brasileiros com Personalidade**:
   - 4 jogadores posicionados ao redor da mesa (Você + Parceiro Norte contra 2 Adversários).
   - 8 personagens icônicos: Zé Malandro (Lapa), Dona Maria (Mooca), Pedrinho (Universitário), Seu Antônio (Piracicaba), Bia da Silva (Osasco), Compadre João, Rafa do Samba e Mestre Zeca.
   - Reações animadas: batem a mão na mesa ao pedir TRUCO, comemoram rodadas, respiram e gesticulam.

3. **Regras Oficiais do Truco Paulista**:
   - Baralho limpo de 40 cartas (sem 8, 9 e 10).
   - Sistema de Vira e cálculo dinâmico das Manilhas:
     - Sequência: `4 ➔ 5 ➔ 6 ➔ 7 ➔ Q ➔ J ➔ K ➔ A ➔ 2 ➔ 3 ➔ 4`
     - Força dos Naipes das Manilhas: **Paus (Zap)** > **Copas (Copeta)** > **Espadas (Espadilha)** > **Ouros (Pica-fumo)**.
     - Força das cartas normais: `3 > 2 > A > K > J > Q > 7 > 6 > 5 > 4`.
   - Melhor de 3 rodadas com regras oficiais de empate (**Canga**).
   - Aumentos sucessivos: **Truco (3) ➔ Seis (6) ➔ Nove (9) ➔ Doze (12)**.
   - **Mão de Onze**: Quando uma equipe atinge 11 pontos, decide se joga (vale 3) ou corre (cede 1).
   - **Mão de Ferro**: Quando ambas as duplas têm 11x11, jogada no escuro.
   - **Carta Coberta**: Permitida na 2ª e 3ª rodadas.

4. **Inteligência Artificial e Vozes Brasileiras**:
   - 4 dificuldades: Iniciante, Intermediário, Avançado e Lendário.
   - Personalidades táticas: Agressivo, Conservador, Equilibrado e Imprevisível.
   - Tomada de decisão realista com avaliação da força da mão, blefe probabilístico e timing humano.
   - Falas icônicas dubladas com Web Speech API: *"TRUUUCO LADRÃO!"*, *"MANDA SEIS!"*, *"AQUI É DOZE!"*, *"ESSA MESA É NOSSA!"*.

5. **Sistema de Áudio Completo (Web Audio API)**:
   - Síntese sonora procedural: estalo de carta na mesa, batida oca na madeira, barulho de embaralhamento, sub-bass cinematográfico de Truco e fanfarras de vitória/derrota.
   - Música ambiente brasileira procedural (bossa/choro suave).
   - 100% offline e sem necessidade de arquivos externos de áudio.

6. **Modo Carreira e Progressão**:
   - 5 Capítulos com narrativa: Boteco do Seu Zé, Churrasco de Domingo, Fazenda do Interior, Praça Central e Arena dos Campeões.
   - Sistema de XP, níveis e conquistas salvas no LocalStorage.

---

## 📁 Estrutura do Projeto

```
Jogo antigravity/
├── index.html            # Estrutura principal e import maps
├── README.md             # Documentação e instruções de execução
├── css/
│   └── style.css         # Estilização completa, tema ouro, glassmorphism e animações
├── js/
│   ├── main.js           # Ponto de entrada, cena 3D e loop de renderização
│   ├── game.js           # Controlador da partida e integração 3D
│   ├── rules.js          # Motor de regras do Truco Paulista e GameState
│   ├── cards.js          # Classes Card e Deck (40 cartas, vira, manilhas)
│   ├── ai.js             # Inteligência artificial com 4 dificuldades e falas
│   ├── characters.js     # Construtor 3D dos personagens humanoides brasileiros
│   ├── animations.js     # Motor de interpolação, animação de cartas e partículas
│   ├── audio.js          # Síntese sonora Web Audio API e Web Speech API
│   ├── ui.js             # Sistema de HUD, modais, placar e overlays
│   ├── career.js         # Modo carreira, conquistas e LocalStorage
│   └── multiplayer.js    # Arquitetura WebSocket com fallback offline
└── assets/
    ├── models/
    ├── textures/
    ├── animations/
    ├── audio/
    └── music/
```

---

## 🚀 Como Executar

Por utilizar módulos ES6 nativos (`type="module"`), o jogo deve ser aberto através de qualquer servidor web local simples ou extensão de Live Server.

### Opção 1: Via Python (Recomendado)
Abra o terminal na pasta do jogo e execute:
```bash
python -m http.server 8000
```
Em seguida, abra o navegador em: `http://localhost:8000`

### Opção 2: Via Node.js (npx serve / http-server)
```bash
npx serve .
```

### Opção 3: VS Code / IDE
Basta clicar com o botão direito em `index.html` e selecionar **"Open with Live Server"**.

---

## 🏆 Créditos
Desenvolvido com carinho para celebrar o esporte mental mais amado do Brasil.
**TRUCO BRASIL — REIS DA MESA © 2026**
