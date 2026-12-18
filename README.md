Este jogo foi feito com ajuda de Inteligência Artificial (IA).

# ASTROVOX NG

<!-- AUTO-BADGES:START -->
![Feito com IA](https://img.shields.io/badge/desenvolvimento-Feito_com_aux%C3%ADlio_de_IA-06b6d4?style=for-the-badge) ![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-22c55e?style=for-the-badge) ![Versão](https://img.shields.io/badge/vers%C3%A3o-v1.2.1-38bdf8?style=for-the-badge) ![Estrelas](https://img.shields.io/badge/gal%C3%A1xia-1024_estrelas-f59e0b?style=for-the-badge) ![Missões](https://img.shields.io/badge/miss%C3%B5es-80_tipos-10b981?style=for-the-badge) ![Multiplayer](https://img.shields.io/badge/co--op-WebSocket_Online-a855f7?style=for-the-badge) ![Desktop](https://img.shields.io/badge/desktop-Linux_AppImage_%7C_.deb_%7C_Win_Setup_%26_Portable-64748b?style=for-the-badge)
<!-- AUTO-BADGES:END -->

> **Transparência de Desenvolvimento:** Este jogo é **feito com auxílio de Inteligência Artificial (IA)** — mecânicas, código, balanceamento e documentação são construídos e evoluídos com apoio de IA.

**ASTROVOX NG** é um jogo 3D espacial em voxel **desenvolvido com auxílio de Inteligência Artificial (IA)** de sobrevivência, exploração galáctica, construção de bases e naves modulares andáveis, combate com armas procedurais, diplomacia de facções humanas, economia interestelar estilo *No Man's Sky* e multiplayer cooperativo online em tempo real.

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
  - [11. Trilha Sonora Sinfônica Adaptativa & Menu de Volume](#11-trilha-sonora-sinfônica-adaptativa--menu-de-volume)
  - [12. Ecossistema das 5 Bolhas Interdependentes & Balanceamento (Tecla Y)](#12-ecossistema-das-5-bolhas-interdependentes--balanceamento-tecla-y)
- [Controles e Atalhos](#controles-e-atalhos)
- [Arquitetura do Código](#arquitetura-do-código)
- [Como Executar Localmente e Compilar Desktop](#como-executar-localmente-e-compilar-desktop)
- [Versionamento Automático e Sincronização do README](#versionamento-automático-e-sincronização-do-readme)
- [Releases](#releases)
- [Licença](#licença)

---

## Panorama do Projeto (Sincronizado Automaticamente)

<!-- AUTO-STATS:START -->
> **Última sincronização automática:** 2026-12-18 · **Versão atual:** `v1.2.1` · **Referência Git:** Sincronização local (sem histórico `.git` inicializado)

| Sistema / Conteúdo | Quantidade Atual no Código |
| :--- | :--- |
| **Estrelas Exploráveis** | **1.024** sistemas estelares (incluindo **Buracos Negros** com Túneis de Minhoca e até 6 planetas por estrela) |
| **Facções & Diplomacia** | **4** facções humanas neutras + **1** facção Pirata hostil permanente |
| **Tipos de Missões** | **80** contratos distintos (20 por facção humana) |
| **Economia Galáctica (NMS)** | **8** economias em 2 ciclos fechados · **21** mercadorias comerciais |
| **Armas Procedurais** | **7** arquétipos · **6** fabricantes · **5** elementos · máx. **3** consertos |
| **Armaduras & Blindagem** | **4** conjuntos completos (**16** peças em 4 slots com bônus 4/4 e reparo) |
| **Blocos & Estruturas Voxel** | **38** tipos de blocos (incluindo água, energia e peças de nave) |
| **Fazendinha (Stardew)** | **10** culturas (rebrota e estrelas) · **4** estações · **4** animais 3D · Barris Artesanais & Caixa de Expedição |
| **Receitas de Fabricação** | **70** receitas (essenciais + Bancada de Fabricação) |
| **Blueprints de Fábrica** | **20** projetos prontos (**5** por classe: Bases, HV, SV e CV) + Estúdio custom (`N`) |
| **Árvore de Progressão** | **12** habilidades (3 ramos) · **13** nós de tecnologia |
| **Ecossistema de Bolhas** | **5** bolhas interdependentes · **11** conexões vivas de sinergia e balanceamento (`Y`) |
| **Tutoriais em Missões** | **15** missões guiadas (**3** por bolha) com passo a passo, rastreador no HUD e recompensas (`F1`) |
| **Arquitetura do Código** | **19** módulos de motor (`src/game/`) · **20** componentes UI (`src/components/`) |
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

#### Sistema Hídrico & Física da Água (Estilo Minecraft)
- Planetas compatíveis possuem **blocos de Água líquida** formando mares, lagos, rios e poças subterrâneas.
- **Simulação de Fluido Voxel Estilo Minecraft:**
  - **Fluxo Horizontal e Busca de Quedas:** Cada bloco fonte espalha água por até **7 blocos** horizontais (níveis `8` → `1`) com superfície inclinada em degraus; quando há um desnível ou buraco a até 4 blocos, a água automaticamente canaliza o fluxo na direção da queda.
  - **Cachoeiras e Gravidade:** Ao atingir uma borda ou caverna aberta, a água cai verticalmente em coluna contínua de cachoeira e volta a se espalhar ao atingir o piso.
  - **Fonte Infinita (`2×2`):** Dois blocos fonte adjacentes sobre terreno sólido ou outra fonte convertem a água corrente entre eles em uma nova **fonte permanente** (poço infinito clássico).
  - **Drenagem Progressiva:** Ao tampar ou remover a nascente, toda a cachoeira e a correnteza drenam e evaporam gradualmente até secar.
  - **Correnteza e Natação:** Correntezas e cachoeiras empurram o astronauta suavemente na direção do fluxo, permitindo nadar para cima em cachoeiras segurando `Espaço`, além de som de mergulho/splash.
  - **Despejar & Coletar Fontes:** Aproxime-se de qualquer corpo d'água para coletar garrafas (`E`) ou use **`Shift + Botão Direito`** (ou `Botão Direito` estando hidratado) com uma **Garrafa de Água** na barra rápida para despejar uma nova fonte d'água em qualquer lugar.
- **Integração Energética e Agrícola:** A água movimenta turbinas hidrelétricas (até 3 blocos de distância), gera vapor para termoelétricas a carvão (`+30%`), resfria reatores de fissão nuclear (evitando perda de 40% da potência), abastece a **Fusão Tokamak** (Deutério) e acelera o crescimento das plantações.

#### Fazendinha Espacial Completa (Estilo Stardew Valley · Tecla `U`)
- **Calendário de 4 Estações & Clima Dinâmico:** Ciclos completos de **Primavera**, **Verão**, **Outono** e **Inverno** (`7` dias por estação, com contador de anos e botão **Dormir / +1 Dia** no painel `U`), combinados com 3 climas: **Ensolarado** (`+15%` crescimento diurno), **Chuva Orbital** (rega automaticamente todas as lavouras ao ar livre) e **Brisa Estelar** (`+25%` velocidade e maior qualidade).
- **Solo Arado, Ferramentas, Fertilizantes & Automação (aba *Fazendinha* em `C`):**
  - **Enxada de Titânio:** Ara blocos de Regolito em **Terra Arada** (`+40%` velocidade de crescimento).
  - **Regador Agrícola (`24` cargas):** Rega uma área `3×3` de uma vez sem consumir Garrafas de Água e recarrega gratuitamente em qualquer lago/rio.
  - **Fertilizantes:** **Solo-Rápido** (`+45%` velocidade) e **Húmus Estelar** (aumenta drasticamente a chance de qualidade **Ouro ★★** e **Irídio ★★★**).
  - **Aspersor `3×3`** e **Aspersor de Irídio `5×5`:** Irrigação automática contínua ao redor do bloco (`+20%` velocidade extra no de Irídio).
  - **Espantalho Orbital:** Protege lavouras em raio de `8` blocos e concede `+12%` bônus de qualidade nas colheitas.
  - **Estufa Hidropônica:** Funciona como a Estufa de *Stardew Valley*, permitindo cultivar qualquer semente inclusive no **Inverno**.
- **10 Culturas com Qualidade por Estrelas & Rebrota Contínua:**
  - Todas as colheitas geram produtos com 4 níveis de qualidade (**Normal**, **Prata ★**, **Ouro ★★** e **Irídio ★★★**) guardados na **Despensa da Fazenda** (sem lotar a mochila), evoluindo o nível de **Fazendeiro (`Nv. 1`–`10`)**.
  - Culturas marcadas com **Rebrota** (*Morango Cósmico*, *Mirtilo Nebular* e *Fruta Estrela*) continuam produzindo após a colheita sem precisar replantar!

| Cultura | Estações | Rebrota | Colheita & Destaque |
| :--- | :---: | :---: | :--- |
| **Chirívia Orbital** | Primavera | Não | Crescimento super rápido (`34s`), ideal para lucro inicial e Suco Artesanal |
| **Morango Cósmico** | Primavera | **Sim** | Rebrota continuamente; altíssimo valor fermentado em Vinho Estelar |
| **Mirtilo Nebular** | Verão | **Sim** | Colhe `3`–`4` frutos por pé em cada ciclo; ótimo para Geleia Cósmica |
| **Melão Solar Gigante** | Verão | Não | Fruto nobre (`2× Ração`, `2× Água`) e excelente matéria-prima para Vinho |
| **Abóbora de Outono** | Outono | Não | Rainha do Outono (`3× Ração` + alto valor de venda e Suco Artesanal) |
| **Fruta Estrela Ancestral** | Verão | **Sim** | Cultura lendária (`+1 Angelita`) que gera o Vinho Estelar mais valioso |
| **Fungo Estelar Cultivado** | Prim/Ver/Out | Não | Fornece `3× Fungo Estelar` para rações espaciais e feno animal |
| **Fruta Solar Hidratante** | Prim/Ver | Não | Colhe diretamente `2× Ração Espacial` + `1× Garrafa de Água` |
| **Alga Criogênica de O₂** | Out/Inv | Não | **Resiste ao Inverno** ao ar livre! Gera `2× Gelo de O₂` + `1× Tanque de O₂` |
| **Flor Quântica de Angelita** | Todas | Não | Prospera em qualquer estação e gera `1× Cristal de Energia` + `2× Angelita` |

- **Rancho & Animais 3D Animados (`Galinha Estelar`, `Vaca Lunar`, `Ovelha Nebular` e `Porco Trufeiro`):**
  - Adote animais no painel **Fazenda (`U`)** — eles passeiam em 3D pelo planeta! Olhe para eles e aperte `E` (ou use o painel) para **acariciar** (`0`–`5` corações de amizade `♥`), **alimentar** (Feno ou pastagem ao sol) e **coletar** **Ovos Estelares**, **Leite Lunar**, **Lã Nebular** e **Trufas Cósmicas** com qualidade proporcional aos corações.
- **Barris Artesanais & Caixa de Expedição:**
  - Processe colheitas e produtos animais nos **Barris Artesanais** em **Vinho Estelar**, **Geleia Cósmica**, **Suco Estelar**, **Maionese Orbital**, **Queijo Lunar**, **Tecido Estelar** e **Óleo de Trufa** (até `3,5×` o valor base).
  - Despache itens individualmente ou toda a produção de uma vez na **Caixa de Expedição** (bloco `E` ou painel `U`) por Créditos Galácticos com bônus do nível de Fazendeiro.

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
- **7 Classes Espectrais (`O`, `B`, `A`, `F`, `G`, `K`, `M`) + Buracos Negros (`BH`):** Supergigantes Azuis, Gigantes Azul-Brancas, Brancas, Amarelo-Brancas, Anãs Amarelas, Anãs Laranjas, Anãs Vermelhas e **Singularidades Galácticas** — incluindo o icônico Buraco Negro Supermassivo central **`Sagittarius-X*`** e dezenas de Buracos Negros estelares espalhados pelos 7 setores.
- **Buracos Negros em 3D & Túneis de Minhoca Gravitacionais:**
  - **Céu 3D Relativístico:** Na superfície dos planetas orbitando um Buraco Negro e na Órbita Real, o céu exibe um **Horizonte de Eventos 3D animado** com anel de fótons incandescente, discos de acreção duplos em rotação, arco de lente gravitacional e jatos polares astrofísicos.
  - **Atalho por Buraco de Minhoca (`1 Comb. Salto`):** Cada Buraco Negro conecta deterministicamente a um sistema distante em outro setor galáctico (`≥ 110 AL`), permitindo atravessar metade da galáxia gastando apenas **1 Combustível de Salto** (com SV ou CV + Motor de Salto) em vez de 3.
  - **Sinergia de Singularidade (Link #11 das Bolhas):** Sistemas de Buraco Negro reduzem **Painéis Solares para `45%`**, amplificam **Reatores de Fissão e Fusão em `+35% kW`**, concedem **`+25%` sorte extra de raridade em Armas Procedurais** e premiam a primeira descoberta com **`+1 Cristal de Angelita` e `+120 XP`**.
- **Planetas & Biomas:** Cada estrela possui seus próprios planetas orbitais (até 6 por sistema, além dos 9 mundos clássicos nos sistemas iniciais *Kepler*, *Cygnus* e *Helios*), combinando **8 biomas** (*Planícies*, *Terras Altas*, *Cânions*, *Bosque de Cristal*, *Floresta de Esporos*, *Geleiras*, *Terras de Cinza* e *Dunas*).
- **Exploração de Superfície e Órbita:**
  - Cavernas subterrâneas, **Masmorras com Cofres de Saque**, Pontos de Interesse (**POIs**), **Vilas Comerciais** em cada planeta e **Estações Orbitais** + campos de asteroides ao sair da atmosfera (`O`).
  - **Mapa Planetário e Mapa Estelar 3D/2D (`M`)** com busca por nome, filtros por setor, classe espectral (incluindo botão rápido **Buracos Negros / `BH`** com arco visual de **Túnel de Minhoca**) e economia, distância em anos-luz e salto interestelar direto.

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
- **Estúdio de Blueprints (`N` e aba `Projetos` em `C`):** Catálogo de fábrica com **20 Blueprints prontos (5 de cada classe — 5 Bases, 5 Planadores HV, 5 Naves Pequenas SV e 5 Naves Capitais CV)** com filtros por classe, além de captura e salvamento ilimitado de projetos personalizados de bases e naves.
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

### 11. Trilha Sonora Sinfônica Adaptativa & Menu de Volume

Trilha orquestral original sintetizada em tempo real via Web Audio API com metais (trompas francesas), cordas sinfônicas, harpa celestial, flauta, tímpanos, caixa militar, coral dramático e reverberação de sala de concerto, inspirada na atmosfera clássica de *Star Wars*:

- **Abertura Galáctica (Menu & Intro):** Fanfarra heroica com metais em intervalos de quintas e quartas, harpa e tímpanos.
- **Horizonte dos Sóis Gêmeos (Exploração Planetária):** Trompa francesa melódica sobre cordas quentes, harpa e flauta.
- **Nebulosa de Polaris (Órbita & Espaço Profundo):** Sinfonia cósmica ampla com cordas flutuantes e metais distantes em gravidade zero.
- **Assalto Imperial (Música de Perigo & Combate):** Ativada instantaneamente com impacto orquestral sempre que o jogador está sendo atacado, sob mira de inimigos/piratas ou em perseguição de Procurado — marcha dramática em tom menor com metais pesados, cordas em staccato, caixa militar, tímpanos e coral.
- **Menu Dedicado de Volume (Mixer Completo):** Acessível pelo botão de alto-falante no **HUD**, no menu de **Pausa (`Esc`)** e em **Configurações** no Menu Inicial, oferecendo barramentos reais de áudio independentes com persistência automática:
  - **Volume Geral (Master)** (`0%`–`100%`) e botão rápido **Mudo / Som Ativo**.
  - **Música Sinfônica** (`0%`–`100%`) com ativação/desativação independente (mais botão rápido no HUD que brilha em vermelho durante combate).
  - **Efeitos Sonoros (SFX)** (`0%`–`100%`) com ativação independente, botão **Testar** (sinal sonoro de prévia) e **Restaurar padrão**.

---

### 12. Ecossistema das 5 Bolhas Interdependentes & Balanceamento (Tecla `Y`)

Em vez de misturar todas as mecânicas em um único bloco desordenado — ou deixá-las isoladas sem propósito —, **ASTROVOX NG** organiza o jogo inteiro em **5 Bolhas Especializadas e Interdependentes**, todas monitoráveis em tempo real pelo painel **Bolhas & Sinergias (`Y`)** e centralizadas em um único motor (`src/game/synergies.ts`):

```text
           +----------------------------------------------------+
           |   BOLHA 1 · Sobrevivência, Água & Fazendinha (U)   |
           |   Patrona: Colonos Livres (OCL)                    |
           +-------------+--------------------------^-----------+
                         | +Mineração, +Vida Máx.,  | +30% Veloc. Estufas/Barris (+kW)
                         | Água p/ Reatores,        | +25% Venda em Estrelas Comerciais
                         | +Rep. OCL na Exportação  | +25% Venda / -20% Sementes (OCL)
                         v                          |
+------------------------+-------------+   +--------+------------------------------+
| BOLHA 2 · Indústria & Energia (P)    |   | BOLHA 4 · 4 Facções, 80 Missões &     |
| Patrona: Sindicato Vespera (STV)     |<->| Economia NMS (J) · Patrona: CMO       |
+-------------+------------------------+   +----+----------------------------+-----+
              | -25% Custo Reparo (>=20kW),     | +20% Dano / -20% Desgaste  | até 25% Economia
              | Armaduras, Munição & Naves      | (FED)                      | Combustível (CMO)
              v                                 v                            v
+-------------+------------------------+   +----+----------------------------+-----+
| BOLHA 3 · Combate, Armas, Armaduras  |<--| BOLHA 5 · Naves Modulares, Órbita &   |
| & Masmorras (K) · Patrona: FED       |   | 1.024 Estrelas (B/M) · Patrona: CMO   |
+--------------------------------------+   +---------------------------------------+
   ^ +Angelitas/Urânio -> Techs (Bolha 2)     ^ Estrelas distantes -> +25% Raridade
   | Abater Piratas -> +Rep. Facções (B4)     | de Armas (Bolha 3) & Rotas NMS (B4)
```

#### As 5 Bolhas e o Patronato 1-para-1 das Facções
| Bolha | Atalho | Facção Patrona | O que inclui | O que alimenta | De quem depende |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **1 · Sobrevivência, Água & Fazendinha** | `U` | **Colonos Livres (OCL)** | Vitals, física da água, 4 estações, clima, 10 culturas, 4 animais 3D, Barris e Caixa de Expedição | `+3%` mineração e `+3` Vida Máx. por nível de Fazendeiro (até `+27%` / `+27 HP`), `-12%` sede/fome no Nv.5+, água p/ reatores, `+Rep. OCL` ao despachar | Rede elétrica positiva (**B2**: `+30%` velocidade em lavouras/barris), **OCL** (**B4**: `+25%` venda / `-20%` sementes e animais), estrelas Comerciais/Científicas (**B5**: `+25%` / `+18%` lucro) |
| **2 · Mineração, Indústria & Energia** | `P` / `C` | **Sindicato Vespera (STV)** | Multiferramenta, 38 blocos, 70 receitas, Solar/Eólica/Hídrica/Carvão/Fissão/Fusão e Eletrólise | Energiza **B1** (`+30%`), dá `-25%` custo de reparo de Armas e Armaduras (**B3**) com `>=20 kW` líquidos, fabrica peças de nave (**B5**) | Água e velocidade do Fazendeiro (**B1**), Angelitas de Masmorras (**B3**) para Tecnologias (`L`), **STV** (**B4**: `+25%` kW total e `-20%` custo kWh na Eletrólise) |
| **3 · Combate, Armas, Armaduras & Masmorras** | `K` | **Federação Solar (FED)** | Armas Procedurais (desgaste + 3 consertos), 4 conjuntos de Armadura, Masmorras, POIs, Piratas e Procurado | Angelitas & minérios raros p/ Tecnologias (**B2**), reputação ao derrotar Piratas (**B4**), segurança orbital/galáctica (**B5**) | Armaduras/Munição/Oficina Energizada `-25%` (**B2**), HP extra e rações (**B1**), **FED** (**B4**: `+20%` dano e `-20%` desgaste por tiro), distância galáctica (**B5**: até `+25%` sorte de raridade) |
| **4 · Diplomacia, 80 Missões & Economia NMS** | `J` | **Consórcio Orion (CMO)** | 4 Facções Humanas neutras, Piratas, 80 tipos de missões e 2 ciclos econômicos (7 economias / 21 mercadorias) | Distribui bônus exclusivos 1-para-1 para **todas** as outras 4 bolhas (`OCL`→B1, `STV`→B2, `FED`→B3, `CMO`→B5) + Créditos | Naves CV com Motor de Salto (**B5**) para rodar os ciclos NMS, além das atividades de **B1–B3** para cumprir as 80 missões |
| **5 · Naves Modulares, Órbita & 1.024 Estrelas** | `B` / `M` | **Consórcio Orion (CMO)** | Naves HV/SV/CV andáveis, Órbita, Estação Polaris, 1.024 estrelas em 7 setores, **Buracos Negros 3D com Túneis de Minhoca** e Tripulação Co-op | Multiplica lucros agrícolas em estrelas Comerciais (`+25%`) e Científicas (`+18%`) (**B1**), amplia Fissão/Fusão (`+35%`, Solar `45%`) em Buracos Negros (**B2**), aumenta raridade de armas na fronteira (`+25%`) e em Singularidades (`+25%`, até `+40%` total) (**B3**), executa ciclos NMS e atalhos de Minhoca por `1` Comb. Salto (**B4**) | Blocos estruturais, reatores nucleares e combustíveis (**B2**), armas/armaduras contra Piratas espaciais (**B3**), **CMO** (**B4**: até `25%` chance de economizar Combustível Orbital/Salto) |

#### Jornada do Pioneiro · Tutoriais em Missões por Bolha (Tecla `F1`)
Para que novos jogadores aprendam todas as mecânicas jogando, o jogo traz uma linha de **15 Missões Tutoriais Guiadas (3 por Bolha)** integrada diretamente ao HUD e ao auto-save:
- **Rastreador Interativo com Evolução ao Vivo no HUD:** Exibe sempre a próxima missão recomendada com **sub-objetivos e contadores em tempo real** (ex.: `Basalto 2/4`, `Regolito 4/4`, `Energia líquida 14/20 kW`, `Peças equipadas 1/2`), barra de progresso percentual, rastreador paralelo de contratos ativos de Facções (`J`), atalho para o passo a passo (`F1`) e botão **Resgatar!** de 1 clique ao concluir.
- **Ordem Guiada (`1`–`15`) + Abas por Bolha:** Começa pela Multiferramenta e Coleta de Água/Fazendinha, avança por Bancada, Colheita/Rancho, Energia (`+20 kW`), Barris/Caixa de Expedição, Armas Procedurais, Armaduras, Masmorras/Tecnologias, 4 Facções, Comércio NMS, Nave Modular, Órbita Real e Salto nas `1.024` Estrelas.
- **Recompensas de Progressão & Fixação:** Cada missão explica *como fazer* passo a passo, mostra *como aquela bolha fortalece as outras* e entrega Créditos, XP, itens iniciais (Células, Sementes, Munição, Combustíveis, Angelitas) e Reputação de Facção.

#### Protocolo de Revisão de Bolhas (Para Toda Nova Mecânica Futura)
Sempre que uma nova mecânica for adicionada ao **ASTROVOX NG**, a revisão do ecossistema segue 4 regras obrigatórias em `src/game/synergies.ts`:
1. **Alocação clara:** Encaixar a mecânica na Bolha mais coerente (ou avaliar uma nova Bolha apenas se ela tiver ciclo próprio completo).
2. **Mínimo de 1 Entrada + 1 Saída:** Toda mecânica nova precisa **consumir ou ser amplificada** por pelo menos uma Bolha existente e **gerar valor mensurável** para outra Bolha.
3. **Sem Travas Mortais (Soft-Lock Zero):** Penalidades (como blecaute ou reputação negativa) podem desacelerar bônus, mas nunca impedir o jogador de recuperar o loop básico.
4. **Visibilidade ao Vivo (`Y`):** Registrar os novos links no painel **Bolhas & Sinergias (`Y`)** e atualizar este diagrama no `README.md`.

---

## Controles e Atalhos

| Tecla / Entrada | Ação |
| :--- | :--- |
| `W` `A` `S` `D` | Movimentação, natação e empuxo 3D da nave (acompanha o nariz nos eixos X, Y e Z) |
| `Mouse` (ou arrastar Botão Dir. na nave) | Mirar / **Voo 3D em X, Y e Z** nas naves SV/CV (incline o nariz para subir, mergulhar e fazer curvas inclinadas; opção **Inverter Eixo Y** no HUD e Pausa) |
| `Controle / Gamepad` | **Analógico Esq.**: mover/acelerar em X/Y/Z · **Analógico Dir.**: voo 3D (guinada e arfagem) · **RB/LB** (`A`/`B`): subir/descer vertical · **LT**: turbo · **RT**: canhões/minerar · **Y**: pilotar · **X**: interior/interagir · **D-Pad ↑**: órbita |
| `Espaço` / `Shift` / `Ctrl` | Pular, Jetpack, subir cachoeiras / Correr ou mergulhar (na nave: propulsor vertical `+Y`/`-Y` e `Ctrl` ativa Turbo) |
| `Botão Esq.` | Minerar blocos / Disparar arma procedural equipada / Canhões duplos da nave |
| `Botão Dir.` | Posicionar bloco / Arar solo (Enxada) / Regar 3×3 ou encher Regador / Plantar ou Fertilizar / Despejar Água (`Shift + Botão Dir.`) / Equipar Armadura |
| `E` | Interagir (Bancadas, Baús, Caixa de Expedição, Barril Artesanal, Acariciar/Coletar Animais, Colher/Regar Lavouras, Vendedores, Cofres, Água, Embarcar) |
| `F` | Assumir pilotagem / Sair do assento da nave |
| `O` | Decolar para Órbita / Reentrar na atmosfera do planeta |
| `Tab` / `G` | Alternar rapidamente entre o slot da Multiferramenta e o slot de Arma na Barra Rápida |
| `1`–`9` / Scroll | Selecionar slot da barra rápida (equipa automaticamente a Multiferramenta ou Arma daquele slot) |
| `Q` / `V` / `Z` / `R` | Beber Água / Comer Ração / Usar Tanque de O₂ / Recarregar Célula da Multiferramenta |
| `I` | Inventário (36 slots) & Painel de Armadura (4 slots, defesa e reparos) |
| `C` | Fabricação & Receitas (incluindo abas de Armaduras e Fazendinha) |
| `U` | Fazendinha Estelar (Estações, Clima, Catálogo de Sementes, Animais 3D, Barris Artesanais & Caixa de Expedição) |
| `Y` | Ecossistema das 5 Bolhas & Matriz Viva de Sinergias (mostra bônus ativos, gargalos e atalhos entre bolhas) |
| `F1` | Jornada do Pioneiro · 15 Missões Tutoriais Guiadas por Bolha (passo a passo, rastreio no HUD e recompensas) |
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
- **Desktop Packaging:** Electron + `electron-builder` (`.AppImage` universal para Linux, `.deb` para Debian 13 & Ubuntu 26.04, instalador NSIS `.exe` e versão **Portable `.exe`** para Windows x64)

<!-- AUTO-MODULES:START -->
### Módulos do Motor (`src/game/`)

- `src/game/armor.ts` — Sistema de armaduras em 4 slots (Capacete, Peitoral, Perneiras, Botas), 4 conjuntos, bônus 4/4 e durabilidade
- `src/game/audio.ts` — Síntese procedural de efeitos sonoros (Web Audio API)
- `src/game/blueprints.ts` — Catálogo de 20 Blueprints de fábrica (5 Bases, 5 HV, 5 SV e 5 CV) com metadados de classe
- `src/game/economy.ts` — Economia galáctica estilo No Man’s Sky (7 economias, 2 ciclos, 21 mercadorias)
- `src/game/engine.ts` — Motor principal 3D Three.js, física, sobrevivência, combate, fazendinha, naves, energia e auto-save
- `src/game/entities.ts` — Modelos 3D de unidades de facção, piratas, animais da fazenda, céu com Buracos Negros relativísticos, drones, mechs e avatares remotos
- `src/game/factions.ts` — 4 facções humanas neutras, Piratas, tabela de reputação e 80 tipos de missões
- `src/game/farming.ts` — Fazendinha completa estilo Stardew Valley (4 estações, clima, 10 culturas com rebrota e qualidade, 4 animais 3D, barris artesanais e caixa de expedição)
- `src/game/galaxy.ts` — Gerador determinístico de 1.024 estrelas, Buracos Negros com Túneis de Minhoca, 7 setores, classes espectrais e planetas
- `src/game/gamepad.ts` — Leitura de controles Gamepad (Xbox, PlayStation, genéricos) com analógicos duplos, zona morta e voo 3D em X/Y/Z
- `src/game/inventory.ts` — Inventário de 36 slots (hotbar + mochila), stacks e baús de 27 slots
- `src/game/music.ts` — Trilha sonora sinfônica adaptativa inspirada em space opera (abertura, exploração, órbita e marcha de perigo)
- `src/game/network.ts` — Cliente WebSocket multiplayer (salas, blocos, chat e tripulação de naves)
- `src/game/synergies.ts` — Arquitetura das 5 Bolhas Interdependentes, motor de sinergias ao vivo (11 conexões) e balanceamento centralizado
- `src/game/textures.ts` — Geração procedural de texturas voxel e ícones 3D em canvas
- `src/game/tutorials.ts` — Jornada do Pioneiro: 15 missões tutoriais guiadas (3 por bolha), rastreio automático e recompensas iniciais
- `src/game/types.ts` — Tipos centrais, 38 blocos, receitas, árvores de habilidades/tecnologias e presets
- `src/game/weapons.ts` — Gerador procedural de armas estilo Borderlands, desgaste e sistema de 3 consertos
- `src/game/world.ts` — Geração de terreno voxel, biomas, física de água, cavernas, POIs e masmorras

### Componentes de Interface (`src/components/`)

`ArsenalModal.tsx` · `BlueprintStudioModal.tsx` · `EcosystemModal.tsx` · `FactionsModal.tsx` · `FarmModal.tsx` · `GalaxyMapView.tsx` · `GameHud.tsx` · `InventoryModal.tsx` · `ItemIcon.tsx` · `LevelBenchModal.tsx` · `Modals.tsx` · `ModularDifficultyEditor.tsx` · `PlanetaryMapModal.tsx` · `PowerGridModal.tsx` · `ShipModal.tsx` · `StorageModal.tsx` · `TitleScreen.tsx` · `TradeModal.tsx` · `TutorialsModal.tsx` · `VolumeMenuModal.tsx`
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

### Instaladores & Portáteis Desktop (Linux & Windows)
Os pacotes são construídos automaticamente pelo GitHub Actions (`.github/workflows/release-installers.yml`) a cada push na `main`/`master` ou tag `v*`:
- **Linux AppImage (Universal · x86_64 · sem instalação):** `chmod +x ASTROVOX-vX.Y.Z-linux-x86_64.AppImage && ./ASTROVOX-vX.Y.Z-linux-x86_64.AppImage`
- **Debian 13 (Trixie · amd64):** `sudo apt install ./ASTROVOX-vX.Y.Z-debian13-amd64.deb`
- **Ubuntu 26.04 LTS (Resolute · amd64):** `sudo apt install ./ASTROVOX-vX.Y.Z-ubuntu26.04-amd64.deb`
- **Windows (x64 · Instalador):** Execute `ASTROVOX-vX.Y.Z-windows-x64-setup.exe`
- **Windows (x64 · Portable · sem instalação):** Execute `ASTROVOX-vX.Y.Z-windows-x64-portable.exe` diretamente (os saves ficam na pasta `ASTROVOX-data` ao lado do executável)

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
   A cada push em `main`/`master`, o workflow calcula a próxima versão semântica, cria apenas a tag `vX.Y.Z` (sem empurrar commits automáticos de volta para `main`, evitando conflitos de sincronização no `README.md` e `package.json`), gera os instaladores Debian 13, Ubuntu 26.04 e Windows x64 e publica a **GitHub Release** com checksums `SHA256`.

---

## Releases

> Esta seção é atualizada automaticamente a cada nova versão gerada por `scripts/auto-version.mjs` ou `npm run docs:sync`.

<!-- AUTO-RELEASES:START -->
### v1.2.1 — 2026-12-18
- **Catálogo de 20 Blueprints (5 por Classe — `N` e `C`):** 5 Bases/Estruturas, 5 Veículos Planadores (HV), 5 Naves Pequenas (SV) e 5 Naves Capitais (CV) com filtros por classe, funções dedicadas (Fazenda, Defesa, Usina Nuclear, Caça, Comércio NMS, Arca e Encouraçado de Buraco Negro) e posicionamento imediato.
- **Buracos Negros & Túneis de Minhoca (`M`):** Singularidades galácticas distribuídas entre as 1.024 estrelas (incluindo o supermassivo `Sagittarius-X*`), renderização 3D relativística no céu/órbita (horizonte de eventos, anel de fótons, discos de acreção e jatos polares), filtro `BH` + arco de minhoca no Mapa Galáctico, salto interestelar por `1 Comb. Salto`, recompensa de primeira descoberta (`+1 Angelita` + `120 XP`) e conexão #11 das Bolhas (`Solar 45%`, `Fissão/Fusão +35% kW`, `Raridade de Armas +25%`).
- **Jornada do Pioneiro (`F1`):** 15 missões tutoriais guiadas (3 por Bolha) com evolução item por item ao vivo no HUD (ex.: `Basalto 2/4`, `Regolito 4/4`, `Energia líquida 12/20 kW`), rastreador de contratos ativos de facções (`J`) e recompensas resgatáveis em 1 clique.
- **Ecossistema das 5 Bolhas Interdependentes (`Y`):** 11 conexões de sinergia e balanceamento cruzado entre Sobrevivência/Fazendinha, Indústria/Energia, Combate/Armas, Diplomacia/Economia NMS e Naves/1.024 Estrelas + Buracos Negros.
- **Fazendinha Completa (Stardew Valley `U`):** 10 culturas com rebrota e estrelas, 4 estações, clima dinâmico, 4 animais 3D, Enxada/Regador, Aspersores 3×3 e 5×5, Espantalhos, Barris Artesanais e Caixa de Expedição.
- **Água Física (Minecraft) & Menu de Volume:** Propagação de água com nascentes infinitas 2×2, baldes/garrafas e mixer independente de volume Master, Música e Efeitos.
- **Versões Portáteis Desktop (Linux AppImage & Windows Portable):** Adicionados pacotes sem instalação `ASTROVOX-v1.2.1-linux-x86_64.AppImage` (com detecção automática de Wayland/sandbox) e `ASTROVOX-v1.2.1-windows-x64-portable.exe` (saves salvos localmente em `ASTROVOX-data` ao lado do executável).
- **Licença MIT & Sincronização GitHub sem Conflitos:** Repositório licenciado sob MIT (`LICENSE`) e pipeline ajustada para publicar tags e instaladores sem sobrescrever `README.md` em `main`.
- **Instaladores & Portáteis Desktop:** `ASTROVOX-v1.2.1-linux-x86_64.AppImage` · `ASTROVOX-v1.2.1-debian13-amd64.deb` · `ASTROVOX-v1.2.1-ubuntu26.04-amd64.deb` · `ASTROVOX-v1.2.1-windows-x64-setup.exe` · `ASTROVOX-v1.2.1-windows-x64-portable.exe`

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

---

## Licença

Este projeto está licenciado sob a **Licença MIT** — consulte o arquivo [`LICENSE`](./LICENSE) para mais detalhes.
