# ASTROVOX NG

<!-- AUTO-BADGES:START -->
![Versão](https://img.shields.io/badge/vers%C3%A3o-v1.2.1-38bdf8?style=for-the-badge) ![Estrelas](https://img.shields.io/badge/gal%C3%A1xia-1024_estrelas-f59e0b?style=for-the-badge) ![Missões](https://img.shields.io/badge/miss%C3%B5es-80_tipos-10b981?style=for-the-badge) ![Multiplayer](https://img.shields.io/badge/co--op-WebSocket_Online-a855f7?style=for-the-badge) ![Desktop](https://img.shields.io/badge/desktop-Debian_%7C_Ubuntu_%7C_Windows-64748b?style=for-the-badge)
<!-- AUTO-BADGES:END -->

**ASTROVOX NG** é um jogo 3D espacial em voxel de sobrevivência, exploração galáctica, construção de bases e naves modulares andáveis, combate com armas procedurais, diplomacia de facções humanas, economia interestelar estilo *No Man's Sky* e multiplayer cooperativo online em tempo real.

---

## Sumário

- [Panorama do Projeto (Sincronizado Automaticamente)](#panorama-do-projeto-sincronizado-automaticamente)
- [Todas as Mecânicas do Jogo](#todas-as-mecânicas-do-jogo)
  - [1. Sobrevivência Raiz, Dificuldade Modular & Túmulo Tecnológico](#1-sobrevivência-raiz-dificuldade-modular--túmulo-tecnológico)
  - [2. Sistema de Água & Plantações Agrícolas](#2-sistema-de-água--plantações-agrícolas)
  - [3. Matriz Energética Completa (Solar, Eólica, Hídrica, Carvão, Fissão & Fusão)](#3-matriz-energética-completa-solar-eólica-hídrica-carvão-fissão--fusão)
  - [4. Galáxia Procedural com 1.024 Estrelas e Exoplanetas](#4-galáxia-procedural-com-1024-estrelas-e-exoplanetas)
  - [5. Naves Modulares, Interiores Andáveis & Tripulação Co-op](#5-naves-modulares-interiores-andáveis--tripulação-co-op)
  - [6. Sistema de Armas Procedurais (Estilo Borderlands)](#6-sistema-de-armas-procedurais-estilo-borderlands)
  - [7. Quatro Facções Humanas, 80 Tipos de Missões & Piratas](#7-quatro-facções-humanas-80-tipos-de-missões--piratas)
  - [8. Economia Galáctica Estilo No Man's Sky](#8-economia-galáctica-estilo-no-mans-sky)
  - [9. Progressão, Angelitas, Habilidades, Tecnologias & Blueprints](#9-progressão-angelitas-habilidades-tecnologias--blueprints)
  - [10. Multiplayer Cooperativo Online](#10-multiplayer-cooperativo-online)
  - [11. Trilha Sonora Sinfônica Adaptativa (Estilo Space Opera)](#11-trilha-sonora-sinfônica-adaptativa-estilo-space-opera)
- [Controles e Atalhos](#controles-e-atalhos)
- [Arquitetura do Código](#arquitetura-do-código)
- [Como Executar Localmente e Compilar Desktop](#como-executar-localmente-e-compilar-desktop)
- [Versionamento Automático e Sincronização do README](#versionamento-automático-e-sincronização-do-readme)
- [Releases](#releases)

---

## Panorama do Projeto (Sincronizado Automaticamente)

<!-- AUTO-STATS:START -->
> **Última sincronização automática:** 2026-12-17 · **Versão atual:** `v1.2.1` · **Referência Git:** `main` @ `f2f715d`

| Sistema / Conteúdo | Quantidade Atual no Código |
| :--- | :--- |
| **Estrelas Exploráveis** | **1.024** sistemas estelares (até 6 planetas por estrela) |
| **Facções & Diplomacia** | **4** facções humanas neutras + **1** facção Pirata hostil permanente |
| **Tipos de Missões** | **80** contratos distintos (20 por facção humana) |
| **Economia Galáctica (NMS)** | **8** economias em 2 ciclos fechados · **21** mercadorias comerciais |
| **Armas Procedurais** | **7** arquétipos · **6** fabricantes · **5** elementos · máx. **3** consertos |
| **Armaduras & Blindagem** | **4** conjuntos completos (**16** peças em 4 slots com bônus 4/4 e reparo) |
| **Blocos & Estruturas Voxel** | **32** tipos de blocos (incluindo água, energia e peças de nave) |
| **Plantações Agrícolas** | **4** culturas cultiváveis com sementes e estufa hidropônica |
| **Receitas de Fabricação** | **54** receitas (essenciais + Bancada de Fabricação) |
| **Árvore de Progressão** | **12** habilidades (3 ramos) · **13** nós de tecnologia |
| **Arquitetura do Código** | **15** módulos de motor (`src/game/`) · **16** componentes UI (`src/components/`) |
<!-- AUTO-STATS:END -->

---

## Todas as Mecânicas do Jogo

### 1. Sobrevivência Raiz, Dificuldade Modular & Túmulo Tecnológico

- **Planeta Inicial Acessível — Akua-442 (Atmosfera Respirável & Clima Temperado · 22°C):**
  - O planeta inicial possui **atmosfera naturalmente respirável** na superfície (O₂ não drena fora d'água e recarrega automaticamente; mergulhos submersos ainda exigem oxigênio), **clima temperado ameno (`22°C`)** com consumo de sede e fome **45% mais lento**, regeneração natural de vida acelerada e **zero piratas**.
- **Início de Expedição (Modo Sobrevivência):**
  - O jogador começa em **Akua-442 (Sistema Kepler)** apenas com **Água Purificada**, **Rações Espaciais** e **2 Tanques de O₂ Portáteis** (sem armas e sem Multiferramenta pronta).
  - A **Multiferramenta (Extrator Nv. 1)** precisa ser fabricada coletando materiais básicos com as mãos (`Clique Esquerdo` em Regolito e Basalto) e abrindo a Fabricação (`C`).
  - **Itens Físicos na Barra Rápida:** A Multiferramenta e todas as Armas Procedurais são objetos físicos do inventário que precisam estar posicionados na **Barra Rápida (`1`–`9`)** para serem empunhados e usados — mantendo todos os atalhos (`1`–`9`, Scroll do mouse, `Tab`/`G` para alternar entre Multiferramenta e Arma, `R` para recarregar célula).
  - Evolução da Multiferramenta em 4 níveis (`Nv. 1` → `Nv. 4`) para minerar Titânio, Cristais de Energia, Carvão, Urânio, Ouro Estelar e Rocha de Magma, alimentada por **Células de Energia (`R`)**.
- **Atributos Vitais:**
  - **Vida**, **Oxigênio (O₂)**, **Sede**, **Fome** e **Energia do Jetpack**.
  - **Tanques de O₂** expansíveis em 3 tiers, recarregáveis por Geradores de O₂ de base/nave ou instantaneamente via Tanque Portátil (`Z`).
  - **Ciclo Dia e Noite** configurável no menu (`6`, `12`, `24`, `48` min ou slider livre de `2` a `60` min), afetando iluminação e geração solar.
- **Modos & Dificuldade Modular:**
  - **Sobrevivência** e **Criativo** (voo livre e todos os blocos/tecnologias liberados).
  - Presets **Leve**, **Equilibrado**, **Alto** e **Modular Personalizado**, com ajuste independente de drenagem de O₂/Fome/Sede, dano/vida/agressividade de inimigos, velocidade de mineração, multiplicador de saques, sistema de Procurado e penalidade de morte.
- **Túmulo Tecnológico:**
  - Ao morrer em modos com penalidade ativa, seus itens, blocos e **Cristais de Angelita** ficam protegidos em um Túmulo Tecnológico sinalizado no mapa (permanente no Equilibrado ou com prazo de 24 min no Alto).
- **Auto-Save Contínuo:**
  - Progresso completo salvo automaticamente no navegador/desktop (inventário, baús, plantações, naves, armas procedurais, reputações, missões, carga comercial e posição).

---

### 2. Sistema de Água & Plantações Agrícolas

#### Sistema Hídrico
- Planetas compatíveis possuem **blocos de Água líquida** formando mares, lagos, rios e poças subterrâneas.
- **Natação e Submersão:** Física aquática dedicada com flutuabilidade, redução de velocidade na água e monitoramento de submersão.
- **Coleta Direta:** Aproxime-se de qualquer corpo d'água para coletar e purificar água em garrafas potáveis (`E`) ou instalar **Bombas Hidrelétricas** a até 3 blocos da água.
- **Integração Energética e Agrícola:** A água movimenta turbinas hidrelétricas, gera vapor para termoelétricas a carvão (`+30%`), resfria reatores de fissão nuclear (evitando perda de 40% da potência), abastece a **Fusão Tokamak** (Deutério) e acelera o crescimento das plantações.

#### Sistema de Plantações
- Plante sementes com `Botão Direito` ou `E` sobre **Regolito** ou **Estufas Hidropônicas** (crescimento acelerado e irrigação otimizada).
- Regar cultivos acelera a maturação em 4 estágios visuais (`0%` → `33%` → `66%` → `100%` maduro) e a colheita devolve de `1` a `2` sementes novas.

| Cultura | Semente | Maturação Base | Colheita |
| :--- | :--- | :---: | :--- |
| **Fungo Estelar Cultivado** | `Semente de Fungo` | 45s | `3× Fungo Estelar` (usado para fabricar Rações Espaciais) |
| **Fruta Solar Hidratante** | `Semente de Fruta` | 60s | `2× Ração Espacial` + `1× Garrafa de Água` |
| **Alga Criogênica de O₂** | `Semente de Alga` | 55s | `2× Gelo de O₂` + `1× Tanque de O₂ Portátil` |
| **Flor Quântica de Angelita** | `Semente de Angelita` | 95s | `1× Cristal de Energia` + `2× Cristal de Angelita` |

---

### 3. Matriz Energética Completa (Solar, Eólica, Hídrica, Carvão, Fissão & Fusão)

Gerencie toda a geração, consumo, baterias (`kWh`) e abastecimento da sua base ou nave pelo painel **Rede Elétrica (`P`)**:

| Fonte de Energia | Bloco | Combustível / Condição | Destaque Técnico |
| :--- | :--- | :--- | :--- |
| **Solar** | `Painel Solar` | Luz solar (ciclo dia/noite) | Geração limpa durante o dia; eficiência varia com a posição do sol |
| **Eólica** | `Turbina Eólica` | Vento atmosférico (24h) | Gera energia dia e noite em planetas com atmosfera (0% no vácuo orbital) |
| **Hidrelétrica & Água** | `Bomba Hidrelétrica` | Até 3 blocos de Água | Gera energia limpa contínua e ativa o fluxo hídrico de resfriamento/vapor da rede |
| **Termoelétrica a Carvão** | `Gerador a Carvão` | `Minério de Carvão` | Alta geração estável; recebe **+30% de bônus (Ciclo a Vapor)** quando conectada à água |
| **Nuclear de Fissão** | `Reator de Fissão` | `Minério de Urânio` | Alta potência (`+140 kW`); exige resfriamento a água para operar a **100%** (sem água limita a **60%** por temperatura) |
| **Nuclear de Fusão** | `Reator de Fusão Tokamak` | Água / Deutério | Potência máxima (`+350 kW`) para grandes bases industriais e Naves Capitais (CV) |

- **Eletrólise na Rede Elétrica (`P`):** Converta excesso de energia armazenada em **Água Purificada**, **Células de Energia** e **Combustível Orbital**.

---

### 4. Galáxia Procedural com 1.024 Estrelas e Exoplanetas

- **1.024 Sistemas Estelares Exploráveis** distribuídos deterministicamente em **7 Setores Galácticos**: *Núcleo Polaris*, *Braço de Orion*, *Braço de Perseu*, *Braço de Carina*, *Braço de Sagitário*, *Nebulosa Draco* e *Fronteira Externa*.
- **7 Classes Espectrais (`O`, `B`, `A`, `F`, `G`, `K`, `M`):** Supergigantes Azuis, Gigantes Azul-Brancas, Brancas, Amarelo-Brancas, Anãs Amarelas, Anãs Laranjas e Anãs Vermelhas.
- **Planetas & Biomas:** Cada estrela possui seus próprios planetas orbitais (até 6 por sistema, além dos 9 mundos clássicos nos sistemas iniciais *Kepler*, *Cygnus* e *Helios*), combinando **8 biomas** (*Planícies*, *Terras Altas*, *Cânions*, *Bosque de Cristal*, *Floresta de Esporos*, *Geleiras*, *Terras de Cinza* e *Dunas*).
- **Exploração de Superfície e Órbita:**
  - Cavernas subterrâneas, **Masmorras com Cofres de Saque**, Pontos de Interesse (**POIs**), **Vilas Comerciais** em cada planeta e **Estações Orbitais** + campos de asteroides ao sair da atmosfera (`O`).
  - **Mapa Planetário e Mapa Estelar 3D/2D (`M`)** com busca por nome, filtros por setor, classe espectral e economia, distância em anos-luz e salto interestelar direto.

---

### 5. Naves Modulares, Interiores Andáveis & Tripulação Co-op

Monte sua própria nave bloco a bloco usando voxels estruturais e módulos funcionais (ou gerencie pelo painel `B`):

- **3 Classes de Veículos/Naves:**
  1. **HV (Veículo Planador):** `Núcleo Planador` — exploração terrestre ágil sobre a superfície.
  2. **SV (Nave Pequena Orbital):** `Cabine SV` + `Propulsores` + `Combustível Orbital` — voo planetário, decolagem para a órbita (`O`) e combate espacial.
  3. **CV (Nave Capital Interestelar):** `Ponte de Nave Capital` + `Motor de Salto` + `Combustível de Salto` — saltos entre qualquer uma das **1.024 estrelas** e interiores amplos.
- **Interiores Andáveis:**
  - Instale **Escotilhas Pressurizadas (`SHIP_DOOR`)**, **Bancadas de Fabricação**, **Geradores de O₂**, **Estufas Hidropônicas**, **Módulos de Carga** e **Reatores** dentro da nave.
  - Entre na nave e **caminhe livremente pelo interior** mesmo em voo ou no espaço; pressione `F` na cabine/ponte para assumir o comando de pilotagem ou levantar do assento.
- **Tripulação Multiplayer (Co-op a Bordo):**
  - Em sessões online, **um jogador pode pilotar a nave enquanto outros jogadores embarcam e caminham livremente pelo interior dela em movimento**, com sincronização de posição relativa (`shipLocalX/Y/Z`) via WebSocket — inclusive durante decolagens, curvas e transições orbitais.

---

### 6. Sistema de Armas Procedurais (Estilo Borderlands)

Cada arma encontrada nos planetas, baús de POIs, masmorras, estações orbitais ou inimigos abatidos é **gerada proceduralmente**, com nome, visual, atributos e comportamento únicos (gerenciáveis no **Arsenal `K`**):

- **6 Arquétipos:** *Pistola*, *Submetralhadora*, *Fuzil de Assalto*, *Escopeta (4–7 projéteis)*, *Rifle Railgun (Sniper)* e *Canhão de Plasma (dano em área)*.
- **6 Fabricantes com Identidade Própria:**
  - **Valkyr Arms** (precisão e críticos altos) · **Hypernova** (cadência extrema) · **Kodiak Heavy** (poder bruto e dispersão pesada) · **Aether Tech** (especialista elemental) · **Zirax Forge** (armamento militar confiscado) · **Polaris Foundry** (alta durabilidade e 25% de desconto em consertos).
- **5 Raridades:** *Comum*, *Incomum*, *Raro*, *Épico* e *Lendário* (armas Épicas e Lendárias podem vir com **Perks Especiais** como *Disparo Duplo*, *Câmara Infinita*, *Liga Estelar*, *Ogiva de Plasma* e *Sobrecarga Quântica*).
- **5 Elementos:** *Plasma Cinético*, *Incendiário* (+dano térmico), *Elétrico* (+35% vs drones/mechs), *Criogênico* (desacelera alvos) e *Quântico* (+chance crítica), influenciados pelo bioma do planeta onde a arma foi encontrada.
- **Desgaste e Limite de 3 Consertos:**
  - Cada disparo consome durabilidade; ao atingir `0%`, a arma quebra e não dispara.
  - Cada arma pode ser **consertada no máximo 3 vezes** usando Titânio e Cristal de Energia. Após esgotar os 3 reparos e quebrar, pode ser desmontada em sucata por Titânio, Cristais e Créditos.
- **Uso na Barra Rápida (`1`–`9`, `Tab` e `K`):**
  - Cada arma obtida vira um item próprio no inventário/barra rápida com barra de integridade visível no slot; clique em **Colocar na Barra** no Arsenal (`K`) ou arraste no Inventário (`I`) e alterne rapidamente com `1`–`9` ou `Tab`.

#### Sistema de Armaduras & Blindagem do Traje (`I` e aba `Armaduras` em `C`)
- **4 Slots de Equipamento:** **Capacete**, **Peitoral**, **Perneiras** e **Botas**, equipáveis via **Inventário (`I`)** (`Shift+Clique` ou `Botão Direito`) ou clicando com o `Botão Direito` ao selecionar a peça na Barra Rápida.
- **4 Conjuntos Completos (16 peças fabricáveis e encontradas em POIs/Masmorras):**
  1. **Traje Colonial (Nv. 1)** — Proteção inicial leve (`+24% DEF`, `+25 Vida`, `+25 O₂` com conjunto 4/4).
  2. **Tática de Titânio (Nv. 2)** — Blindagem de combate (`+42% DEF`, `+50 Vida`, `-20% gasto de Jetpack` com conjunto 4/4).
  3. **Exoesqueleto de Plasma (Nv. 3)** — Mobilidade e energia (`+58% DEF`, `+85 Vida`, `+60 O₂`, `+14% Velocidade` com conjunto 4/4).
  4. **Quântica Estelar (Nv. 4)** — Blindagem suprema (`+78% DEF`, `+130 Vida`, `+100 O₂`, `-35% Jetpack`, `+18% Velocidade` com conjunto 4/4).
- **Durabilidade & Reparo:** Peças sofrem desgaste proporcional ao dano recebido em combate e podem ser reparadas diretamente no painel de Armadura (`I`) usando Titânio (e Cristal nos tiers avançados).

---

### 7. Quatro Facções Humanas, 80 Tipos de Missões & Piratas

Acesse diplomacia, reputação e contratos pela tecla **`J`**:

#### As 4 Facções Humanas (Todas começam Neutras — `0` de reputação)

| Facção | Sigla | Foco Principal | Rival |
| :--- | :---: | :--- | :--- |
| **Federação Solar** | `FED` | Defesa orbital, ordem e caça a piratas | Sindicato |
| **Consórcio Mercante Orion** | `CMO` | Rotas interestelares, comércio e mineração industrial | Colonos |
| **Ordem dos Colonos Livres** | `OCL` | Plantações, água pura, energia limpa e colônias | Consórcio |
| **Sindicato Tecnológico Vespera** | `STV` | Reatores de fissão/fusão, pesquisa quântica e artefatos | Federação |

- **Sistema de Reputação Dinâmica (`-100` a `+100`):**
  - Faixas: *Inimigo Mortal*, *Hostil* (`≤ -25`, passam a atacar o jogador), *Neutro*, *Amigável*, *Aliado* e *Exaltado*.
  - **Perder reputação:** Atacar unidades de uma facção humana (`-8`) ou abater (`-18`), podendo acionar o nível de **Procurado** daquela facção.
  - **Ganhar reputação:** Concluir missões da facção ou abater Piratas em sistemas controlados por ela (`+6`).
  - Reputação positiva garante **descontos nas compras** e **bônus nas vendas** nos mercados controlados pela facção.
- **80 Tipos de Missões Únicas (20 por Facção):**
  - Distribuídas em 6 categorias: *Combate*, *Mineração*, *Comércio*, *Colônia*, *Exploração* e *Engenharia*.
  - Objetivos rastreados automaticamente em tempo real (abater piratas/mechs/rivais, minerar minérios específicos, colher plantações, lucrar em rotas comerciais, fabricar itens, construir blocos/energia, coletar água, limpar masmorras/POIs, visitar sistemas estelares, saquear ou reparar armas). Até **6 contratos ativos** simultâneos.

#### Corsários do Vazio (Piratas)
- **Inimigos permanentes de todos:** Atacam o jogador **e todas as 4 facções humanas** (unidades humanas e piratas entram em combate entre si em superfície e órbita).
- **Sem diplomacia:** Não é possível virar aliado dos Piratas.
- **Proteção do Planeta Inicial:** Piratas **nunca surgem no planeta inicial (`Akua-442 / Kepler`)**, permitindo ao jogador estabelecer sua base e equipamentos com segurança antes de enfrentar o espaço profundo.

---

### 8. Economia Galáctica Estilo No Man's Sky

Cada uma das **1.024 estrelas** possui deterministicamente uma **Facção Controladora**, um **Nível de Riqueza** (`★ Em Desenvolvimento`, `★★ Equilibrada`, `★★★ Próspera`) e uma entre **7 Economias** conectadas em **2 ciclos comerciais fechados**:

#### Ciclo Industrial (4 Economias)
```text
Mineração ──▶ Manufatura ──▶ Alta Tecnologia ──▶ Geração de Energia ──▶ Mineração
```

#### Ciclo Comercial (3 Economias)
```text
Comercial ──▶ Materiais Avançados ──▶ Científica ──▶ Comercial
```

- **21 Mercadorias Comerciais (3 Tiers por Economia):**
  - Compre excedentes locais com **desconto (`-15%` a `-34%`)** nos terminais de **Comércio Galáctico** (Vilas e Estações Orbitais) e transporte no porão comercial da nave até uma estrela da próxima economia do ciclo para vender com **lucro de `+36%` a `+78%`**.
  - Estrelas **Prósperas (`★★★`)** oferecem maiores estoques (incluindo mercadorias de luxo Tier 3), maiores descontos na compra e maiores margens na venda.
  - Use o **filtro de Economia** no **Mapa Estelar (`M`)** para planejar rapidamente sua próxima rota lucrativa.

---

### 9. Progressão, Angelitas, Habilidades, Tecnologias & Blueprints

- **Bancada de Leveis (`L`):** Converta **Cristais de Angelita** em XP para subir de patente (*Cadete Planetário* → *Explorador Orbital* → *Pioneiro Galáctico* → *Comandante de Frota* → *Arquiteto Estelar*) e ganhar vida, O₂, dano e velocidade de mineração.
- **Árvore de Habilidades (12 nós em 3 ramos):** *Sobrevivência & Traje*, *Mineração & Engenharia* e *Combate & Tática*.
- **Árvore de Tecnologias (13 nós):** Desbloqueie equipamentos avançados, estufas, energias renováveis, fissão, fusão, veículos HV, naves SV, motor de salto e nave capital CV.
- **Estúdio de Blueprints (`N`):** Salve, importe, exporte e instancie projetos personalizados de bases e naves.
- **Armazenamento Persistente:** Inventário de 36 slots (`9` hotbar + `27` mochila) e **Baús de Base** de 27 slots individuais.

---

### 10. Multiplayer Cooperativo Online

- Servidor integrado **Express + WebSocket (`ws`)** em `server.ts`.
- **Salas por Código (`T` ou Menu *Tripulação Co-op*):** Crie ou entre em qualquer sala (ex.: `ALPHA-01`, compartilhável via `?room=CODIGO`).
- **Sincronização em Tempo Real:**
  - Jogadores remotos 3D com nome, cor de traje, jetpack e ferramenta equipada.
  - Alterações de blocos voxel em todos os planetas da galáxia (clássicos e procedurais `g_<estrela>_<planeta>`).
  - Ciclo solar sincronizado, chat de tripulação e **Naves Compartilhadas com Tripulação Andável** a bordo.

---

### 11. Trilha Sonora Sinfônica Adaptativa (Estilo Space Opera)

Trilha orquestral original sintetizada em tempo real via Web Audio API com metais (trompas francesas), cordas sinfônicas, harpa celestial, flauta, tímpanos, caixa militar, coral dramático e reverberação de sala de concerto, inspirada na atmosfera clássica de *Star Wars*:

- **Abertura Galáctica (Menu & Intro):** Fanfarra heroica com metais em intervalos de quintas e quartas, harpa e tímpanos.
- **Horizonte dos Sóis Gêmeos (Exploração Planetária):** Trompa francesa melódica sobre cordas quentes, harpa e flauta.
- **Nebulosa de Polaris (Órbita & Espaço Profundo):** Sinfonia cósmica ampla com cordas flutuantes e metais distantes em gravidade zero.
- **Assalto Imperial (Música de Perigo & Combate):** Ativada instantaneamente com impacto orquestral sempre que o jogador está sendo atacado, sob mira de inimigos/piratas ou em perseguição de Procurado — marcha dramática em tom menor com metais pesados, cordas em staccato, caixa militar, tímpanos e coral.
- **Controles Rápidos:** Botão de música dedicado no HUD (brilha em vermelho durante a trilha de perigo) e controle deslizante de volume independente no menu de Pausa (`Esc`).

---

## Controles e Atalhos

| Tecla / Entrada | Ação |
| :--- | :--- |
| `W` `A` `S` `D` | Movimentação, natação e pilotagem direcional |
| `Espaço` / `Shift` | Pular, Jetpack / Correr (ou subir/descer na nave) |
| `Botão Esq.` | Minerar blocos / Disparar arma procedural equipada |
| `Botão Dir.` | Posicionar bloco / Plantar semente / Usar consumível / Equipar peça de Armadura na barra rápida |
| `E` | Interagir (Bancadas, Baús, Vendedores, Cofres, Coletar Água, Colher Plantações, Embarcar) |
| `F` | Assumir pilotagem / Sair do assento da nave |
| `O` | Decolar para Órbita / Reentrar na atmosfera do planeta |
| `Tab` / `G` | Alternar rapidamente entre o slot da Multiferramenta e o slot de Arma na Barra Rápida |
| `1`–`9` / Scroll | Selecionar slot da barra rápida (equipa automaticamente a Multiferramenta ou Arma daquele slot) |
| `Q` / `V` / `Z` / `R` | Beber Água / Comer Ração / Usar Tanque de O₂ / Recarregar Célula da Multiferramenta |
| `I` | Inventário (36 slots) & Painel de Armadura (4 slots, defesa e reparos) |
| `C` | Fabricação & Receitas (incluindo aba dedicada de Armaduras) |
| `P` | Rede Elétrica (Solar, Eólica, Hídrica, Carvão, Fissão, Fusão & Eletrólise) |
| `M` | Mapa Planetário & Mapa Galáctico (1.024 estrelas + filtro de economia) |
| `B` | Engenharia e Combustível de Naves |
| `N` | Estúdio de Blueprints |
| `L` | Bancada de Leveis, Habilidades e Tecnologias |
| `K` | Arsenal de Armas Procedurais (equipar, consertar até 3×, desmontar) |
| `J` | Facções Humanas, Reputação, Piratas e 80 Tipos de Missões |
| `T` | Multiplayer Co-op & Chat da Sala |
| `Esc` | Pausar / Fechar janela ativa |

---

## Arquitetura do Código

- **Frontend 3D:** React 19 + TypeScript + Tailwind CSS v4 + Three.js + Lucide Icons
- **Backend & Multiplayer:** Node.js + Express + WebSocket (`ws`)
- **Desktop Packaging:** Electron + `electron-builder` (`.deb` para Debian 13 & Ubuntu 26.04 e instalador NSIS `.exe` para Windows x64)

<!-- AUTO-MODULES:START -->
### Módulos do Motor (`src/game/`)

- `src/game/armor.ts` — Sistema de armaduras em 4 slots (Capacete, Peitoral, Perneiras, Botas), 4 conjuntos, bônus 4/4 e durabilidade
- `src/game/audio.ts` — Síntese procedural de efeitos sonoros (Web Audio API)
- `src/game/economy.ts` — Economia galáctica estilo No Man’s Sky (7 economias, 2 ciclos, 21 mercadorias)
- `src/game/engine.ts` — Motor principal 3D Three.js, física, sobrevivência, combate, naves, energia e auto-save
- `src/game/entities.ts` — Modelos 3D de unidades de facção, piratas, drones, mechs e avatares remotos
- `src/game/factions.ts` — 4 facções humanas neutras, Piratas, tabela de reputação e 80 tipos de missões
- `src/game/farming.ts` — Sistema de plantações, sementes, crescimento, hidratação e colheita
- `src/game/galaxy.ts` — Gerador determinístico de 1.024 estrelas, 7 setores, classes espectrais e planetas
- `src/game/inventory.ts` — Inventário de 36 slots (hotbar + mochila), stacks e baús de 27 slots
- `src/game/music.ts` — Trilha sonora sinfônica adaptativa inspirada em space opera (abertura, exploração, órbita e marcha de perigo)
- `src/game/network.ts` — Cliente WebSocket multiplayer (salas, blocos, chat e tripulação de naves)
- `src/game/textures.ts` — Geração procedural de texturas voxel e ícones 3D em canvas
- `src/game/types.ts` — Tipos centrais, 32 blocos, receitas, árvores de habilidades/tecnologias e presets
- `src/game/weapons.ts` — Gerador procedural de armas estilo Borderlands, desgaste e sistema de 3 consertos
- `src/game/world.ts` — Geração de terreno voxel, biomas, oceanos/lagos, cavernas, POIs e masmorras

### Componentes de Interface (`src/components/`)

`ArsenalModal.tsx` · `BlueprintStudioModal.tsx` · `FactionsModal.tsx` · `GalaxyMapView.tsx` · `GameHud.tsx` · `InventoryModal.tsx` · `ItemIcon.tsx` · `LevelBenchModal.tsx` · `Modals.tsx` · `ModularDifficultyEditor.tsx` · `PlanetaryMapModal.tsx` · `PowerGridModal.tsx` · `ShipModal.tsx` · `StorageModal.tsx` · `TitleScreen.tsx` · `TradeModal.tsx`
<!-- AUTO-MODULES:END -->

---

## Como Executar Localmente e Compilar Desktop

### Requisitos
- Node.js `22+` e `npm`

### Desenvolvimento Web + Multiplayer
```bash
npm install
npm run dev
```
O servidor inicia na porta `3000` (`http://localhost:3000`) com o servidor WebSocket cooperativo integrado.

### Build de Produção & Validação
```bash
npm run lint
npm run build
npm start
```

### Instaladores Desktop (Linux & Windows)
Os instaladores são construídos automaticamente pelo GitHub Actions (`.github/workflows/release-installers.yml`) a cada push na `main`/`master` ou tag `v*`:
- **Debian 13 (Trixie · amd64):** `sudo apt install ./ASTROVOX-vX.Y.Z-debian13-amd64.deb`
- **Ubuntu 26.04 LTS (Resolute · amd64):** `sudo apt install ./ASTROVOX-vX.Y.Z-ubuntu26.04-amd64.deb`
- **Windows (x64):** Execute `ASTROVOX-vX.Y.Z-windows-x64-setup.exe`

---

## Versionamento Automático e Sincronização do README

Este repositório mantém **versão semântica (SemVer)**, **Releases** e o **`README.md`** sempre sincronizados automaticamente:

1. **No Git Local (a cada commit):**
   Ative o hook versionado `.githooks/pre-commit` uma única vez após clonar ou inicializar o Git:
   ```bash
   npm run git:setup-hooks
   ```
   A partir daí, **todo `git commit`** executa automaticamente `node scripts/update-readme.mjs`, atualizando os badges, contagens reais do código, lista de módulos e releases no `README.md` e incluindo-o no commit.

2. **Sincronização Manual Rápida:**
   ```bash
   npm run docs:sync
   ```

3. **Versionamento Semântico Automático (`scripts/auto-version.mjs`):**
   - `feat:` nos commits → incrementa **minor** (`1.X.0`)
   - `BREAKING CHANGE` ou `!:` → incrementa **major** (`X.0.0`)
   - `fix:`, `chore:`, `refactor:`, etc. → incrementa **patch** (`1.0.X`)

   Comandos disponíveis:
   ```bash
   npm run version:auto   # Calcula bump via commits, atualiza package.json, electron/package.json e README.md, cria commit e tag
   npm run version:patch  # Força bump patch
   npm run version:minor  # Força bump minor
   npm run version:major  # Força bump major
   ```

4. **No GitHub Actions (`.github/workflows/release-installers.yml`):**
   A cada push em `main`/`master`, o workflow calcula a próxima versão semântica, atualiza `package.json`, `electron/package.json` e a seção de **Releases** deste `README.md`, faz commit com `[skip ci]`, cria a tag `vX.Y.Z`, gera os instaladores Debian 13, Ubuntu 26.04 e Windows x64 e publica a **GitHub Release** com checksums `SHA256`.

---

## Releases

> Esta seção é atualizada automaticamente a cada nova versão gerada por `scripts/auto-version.mjs`, GitHub Actions ou novas tags `v*` no Git.

<!-- AUTO-RELEASES:START -->
### v1.2.1 — 2026-12-17
- Atualização automática de versão para v1.2.1
- **Instaladores Desktop:** `ASTROVOX-v1.2.1-debian13-amd64.deb` · `ASTROVOX-v1.2.1-ubuntu26.04-amd64.deb` · `ASTROVOX-v1.2.1-windows-x64-setup.exe`

### v1.2.0 — 2026-12-17
- feat(audio): add adaptive space opera symphonic soundtrack system (`1701a70`)
- **Instaladores Desktop:** `ASTROVOX-v1.2.0-debian13-amd64.deb` · `ASTROVOX-v1.2.0-ubuntu26.04-amd64.deb` · `ASTROVOX-v1.2.0-windows-x64-setup.exe`

### v1.1.0 — 2026-12-17
- feat: add automated release workflow, semantic versioning, and multiplayer ship systems (`169e0e5`)
- feat: add orbital navigation, tech/skill trees, and planetary expansions (`a7aed5d`)
- feat: update title to ASTROVOX NG and improve title screen ui (`cb610fe`)
- **Instaladores Desktop:** `ASTROVOX-v1.1.0-debian13-amd64.deb` · `ASTROVOX-v1.1.0-ubuntu26.04-amd64.deb` · `ASTROVOX-v1.1.0-windows-x64-setup.exe`

### v1.0.0 — 2026-12-17
- **Trilha Sonora Sinfônica Adaptativa (Estilo Space Opera / Star Wars):** Motor orquestral em tempo real com 4 temas originais (*Abertura Galáctica*, *Horizonte dos Sóis Gêmeos*, *Nebulosa de Polaris* e *Assalto Imperial* para perigo/combate) que alternam automaticamente quando o jogador é atacado, com botão de música no HUD e volume independente na Pausa (`Esc`).
- **Barra Rápida Física para Armas e Multiferramenta:** A Multiferramenta e todas as Armas Procedurais agora são itens físicos que precisam ser colocados na Barra Rápida (`1`–`9`) para minerar ou disparar, preservando os atalhos `1`–`9`, Scroll, `Tab`/`G` e `R`.
- **Sistema de Armaduras:** 4 slots de equipamento (*Capacete*, *Peitoral*, *Perneiras*, *Botas*), 4 conjuntos completos (16 peças fabricáveis na aba *Armaduras* em `C` e saqueáveis em POIs/masmorras), redução de dano %, bônus 4/4, desgaste e reparo no Inventário (`I`).
- **Planeta Inicial Respirável e Temperado (`Akua-442`):** Atmosfera respirável na superfície (`O₂` natural), clima temperado `22°C`, sede/fome 45% mais lentas, regeneração natural mais rápida e sem piratas.
- **Menu Inicial:** Correção definitiva de hover duplo e salto vertical ao passar o mouse em *Continuar*.
- **Diplomacia & Facções:** Substituição dos inimigos por **4 facções humanas neutras** (*Federação Solar*, *Consórcio Mercante Orion*, *Ordem dos Colonos Livres* e *Sindicato Tecnológico Vespera*) com reputação dinâmica (`-100` a `+100`) e **80 tipos distintos de missões** (`20` por facção, tecla `J`).
- **Piratas (*Corsários do Vazio*):** Inimigos permanentes de todos (jogador e facções humanas), sem diplomacia e bloqueados no planeta inicial (*Akua-442*).
- **Economia Galáctica (No Man's Sky):** 7 economias distribuídas nas **1.024 estrelas** em 2 ciclos fechados (Industrial e Comercial), 21 mercadorias em 3 níveis de riqueza e filtro de economia no Mapa Estelar (`M`).
- **Armas Procedurais (Borderlands):** 6 arquétipos, 6 fabricantes, 5 raridades, 5 elementos, perks épicos/lendários, desgaste por disparo e limite de **3 consertos** (`K`).
- **Sobrevivência & Agricultura:** Início raiz apenas com Água, Rações e 2 Tanques de O₂ (Multiferramenta fabricável), sistema hídrico completo e **4 plantações cultiváveis** com Estufa Hidropônica.
- **Matriz Energética & Naves Andáveis:** Energia Solar, Eólica, Hidrelétrica, Carvão (ciclo a vapor), Fissão Nuclear (resfriada a água) e Fusão Nuclear Tokamak (`P`), além de naves modulares andáveis com **Tripulação Co-op** (um jogador pilota enquanto outros caminham dentro da nave).
- **Infraestrutura Git:** Versionamento semântico automático, sincronização automática do `README.md` via hook `pre-commit` e pipeline de instaladores Desktop (`Debian 13`, `Ubuntu 26.04` e `Windows x64`).
- **Instaladores Desktop:** `ASTROVOX-v1.0.0-debian13-amd64.deb` · `ASTROVOX-v1.0.0-ubuntu26.04-amd64.deb` · `ASTROVOX-v1.0.0-windows-x64-setup.exe`
<!-- AUTO-RELEASES:END -->
