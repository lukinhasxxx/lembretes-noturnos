// Cena apagada: as luzes da casa, os LEDs e as velas por cima da foto da varanda apagada.
// Tudo em pixels da arte (frame 1920x1080), medido no poster-cena.jpg.

// A foto da varanda com as luzes apagadas (feita com IA a partir do poster, esticada para 1920x1080).
// Ela bate com o vídeo, então pode ficar por cima dele sem "fantasma".
export const FOTO_APAGADA = '/imagens/teste_apagado.webp'

// O recorte da cidade: por esse "buraco" na foto aparece o vídeo, então a cidade e a chuva continuam vivas.
// Contorno da abertura da varanda (debaixo do teto, entre a parede e o poste da direita, acima do sofá e do
// corrimão). Pontos em sentido horário, começando em cima à esquerda.
export const RECORTE_DA_CIDADE = [
    // em cima: desvia do refletor verde pendurado (x≈1555), que fica apagado na foto
    [1120, 270], [1400, 256], [1490, 262], [1525, 292], [1595, 292], [1640, 250], [1700, 280],
    [1760, 420], [1810, 480], [1830, 660],
    // embaixo à direita: passa acima das velas da mesinha do canto e da lanterna perto do corrimão
    [1815, 760], [1700, 800], [1630, 845], [1520, 905], [1430, 860], [1400, 780], [1380, 670], [1280, 660], [1200, 630], [1130, 624], [1060, 610],
    [1044, 580], [1050, 460], [1090, 450], [1120, 400],
]
// quanto a borda do recorte é macia (desfoque, em px da arte)
export const MACIEZ_DO_RECORTE = 6

// Teste: as lanternas também ficam recortadas, então a chama do vídeo (que se mexe) aparece na varanda apagada.
// Recorte justo, no formato da lanterna (cúpula estreita em cima), senão aparece em volta a parede acesa do vídeo.
// esmaece (opcional): de que altura até que altura o recorte vai sumindo para baixo (a vela é acesa pela chama, então
// só o topo dela brilha; o corpo vai escurecendo)
export const RECORTE_DAS_LANTERNAS = [
    // a do batente da porta, em cima da escada
    { id: 'porta', pontos: [[290, 706], [298, 706], [308, 719], [316, 735], [316, 814], [268, 814], [268, 735], [279, 719]] },
    // a de baixo, no degrau ao lado da mureta
    { id: 'degrau', pontos: [[216, 834], [226, 834], [240, 846], [250, 864], [253, 879], [253, 946], [188, 946], [188, 879], [191, 864], [202, 846]] },
    // a pequena no pé da porta da direita
    { id: 'porta-direita', pontos: [[587, 724], [593, 724], [599, 733], [601, 743], [601, 771], [576, 771], [576, 743], [580, 733]] },
    // a vela grande em cima da mureta
    { id: 'vela', pontos: [[108, 628], [118, 628], [132, 640], [132, 705], [94, 705], [94, 640]], esmaece: { de: 650, ate: 705 } },
    // a pequena ao lado do relógio, embaixo da grade
    { id: 'relogio', pontos: [[975, 418], [985, 418], [992, 428], [992, 456], [965, 456], [965, 428]] },
    // as duas da mesinha do sofá: a velinha no copo escuro (só a chama e o topo) e o pote de vidro com vela
    { id: 'vela-sofa', pontos: [[1025, 818], [1040, 818], [1042, 826], [1041, 845], [1024, 845], [1023, 826]], esmaece: { de: 834, ate: 845 } },
    { id: 'pote-sofa', pontos: [[1045, 823], [1078, 823], [1080, 830], [1077, 874], [1043, 874], [1042, 830]] },
    // a do chão perto do corrimão, ao lado da mesa redonda
    { id: 'corrimao', pontos: [[1356, 888], [1384, 888], [1392, 900], [1391, 947], [1346, 947], [1345, 900]] },
    // as duas velas da mesinha do canto (a de trás e a da frente)
    { id: 'vela-mesinha-tras', pontos: [[1720, 849], [1727, 849], [1745, 858], [1745, 925], [1703, 925], [1703, 858]], esmaece: { de: 868, ate: 925 } },
    { id: 'vela-mesinha-frente', pontos: [[1740, 933], [1747, 933], [1757, 943], [1757, 1030], [1725, 1030], [1725, 943]], esmaece: { de: 953, ate: 1010 } },
]
export const MACIEZ_DAS_LANTERNAS = 2

// A luz das velas e lanternas nos arredores (chão molhado, degraus, paredes), do jeito "Light Mix": de luz_velas.jpeg
// (todas acesas, luz branca), só em volta de cada chama e sem as próprias lanternas/velas (ali a chama vem do vídeo).
// Cor fixa de chama (não segue a cor dos LEDs); forca baixa porque o reflexo fica parado e a chama mexe.
// O tablet com a cena apagada: o corpo (a imagem) escurece junto com a foto (1 = normal). A tela não escurece.
export const TABLET_NO_ESCURO = { corpo: 0.38 }

// Brilho da tela dos dois tablets (o do modal e o da mesa), em % (vai virar configuração do sistema):
// 30% = 30% do brilho normal; 100% = o máximo (brilho 1.23, o antigo 80%). padrao: onde a barra começa (85% ≈ brilho normal).
export const BRILHO_DA_TELA = { minimo: 30, maximo: 100, brilhoNoMinimo: 0.3, brilhoNoMaximo: 1.23, padrao: 85 }
// A tela do tablet da mesa sempre um pouco mais forte que a do modal: 10% a mais no mínimo, até 17% a mais no 100%
export const TELA_DA_MESA_A_MAIS = { noMinimo: 0.1, noMaximo: 0.17 }

export const LUZ_DAS_VELAS = { mapa: '/imagens/luz_velas.webp', cor: '#ff9a3c', forca: 0.8 }

// As luzes de LED da varanda, feitas do jeito "Light Mix": cada lugar tem um MAPA DE LUZ, tirado de uma foto da
// varanda apagada com só aquela luz acesa (branca), feita com IA a partir da teste_apagado.jpg. O mapa guarda só a
// luz (onde ela bate e com que força) na transparência; a cor é pintada aqui, então qualquer cor serve.
// Luz nova = gerar a foto com a luz no lugar, tirar o mapa (diferença para a apagada) e pôr uma entrada aqui.
// ponto: onde a luz fica na foto (px da arte, 1920x1080), o centro do brilho do mapa: é onde vai o pontinho dela no
// mapa do app Varanda
export const LUZES_DE_LED = [
    { id: 'sofa', ponto: [939, 916], nome: 'LED sofá', mapa: '/imagens/luz_sofa.webp' },
    // as duas vieram da mesma foto (outro.jpg): estão longe uma da outra, então cada mapa pega só a sua região
    { id: 'escada', ponto: [493, 934], nome: 'LED escada', mapa: '/imagens/luz_escada.webp' },
    { id: 'corrimao', ponto: [1470, 901], nome: 'LED corrimão', mapa: '/imagens/luz_corrimao.webp' },
    // plantas: de relogio_lateral_direita_inferior.jpg (o relógio dessa foto ficou ruim e ficou de fora)
    { id: 'plantas', ponto: [1699, 890], nome: 'LED plantas', mapa: '/imagens/luz_plantas.webp' },
    // balcão do bar: de balcao_e_teto.jpg (o teto dessa foto ficou errado e ficou de fora)
    { id: 'balcao', ponto: [537, 511], nome: 'LED balcão', mapa: '/imagens/luz_balcao.webp' },
    // teto: fita na borda de fora do teto, acendendo as plantinhas penduradas (de teto_novo.jpeg)
    // forca: quanto da luz aparece (1 = normal); o teto forte demais ficou feio
    { id: 'teto', ponto: [1357, 174], nome: 'LED teto', mapa: '/imagens/luz_teto.webp', forca: 0.5 },
    // grade: a varandinha de metal ao lado do relógio (fita embaixo da plataforma + corrimão; o reflexo no vidro
    // da janela veio junto), de grade.jpeg
    { id: 'grade', ponto: [1014, 404], nome: 'LED grade', mapa: '/imagens/luz_grade.webp' },
    // lampadinhas: o cordão de lâmpadas que já existe no teto, aceso (de lampadinhas.jpeg)
    { id: 'lampadinhas', ponto: [1042, 81], nome: 'Lampadinhas', mapa: '/imagens/luz_lampadinhas.webp' },
    // bar: a luminária que já existe no teto do bar, fazendo uma poça de luz no chão de madeira (de teste_bar.jpeg; o
    // mapa só pega o vão da porta, e o ponto fica na própria luminária)
    { id: 'bar', ponto: [514, 262], nome: 'Luz do bar', mapa: '/imagens/luz_bar.webp' },
]

// A luz do rádio, no mesmo jeito (de luz_radio_baixo.jpeg, feita em cima da base_radio.jpg, que é a foto apagada
// com o rádio no lugar). Acende junto com o rádio e na cor dele.
// - embaixo: a fita de LED debaixo do rádio, batendo no degrau (fica atrás do rádio; desenhada no WebGL)
// - furos: o brilho dos furinhos da lateral, que vai POR CIMA do rádio (senão a imagem do rádio esconde). Fica fora do
//   WebGL (que é desenhado atrás do rádio), como uma camadinha pequena: o mapa é só o recorte do brilho (26x38), e
//   x/y/largura/altura dizem onde ele fica na arte. Camada pequena = mistura barata (a de tela cheia pesava)
export const LUZ_DO_RADIO = '/imagens/luz_radio_baixo.webp'
export const LUZ_DOS_FUROS_DO_RADIO = { mapa: '/imagens/luz_radio_furos.webp', x: 388, y: 810, largura: 26, altura: 38 }
// quanto mover o brilho (centro em x≈400, y≈830) até cada furo do rádio do site (em px da arte), medido no playerRadio.png
export const DESLOCAMENTO_DOS_FUROS = [[-2.5, -9], [5, -6]]

// As cores que a pessoa pode escolher para os LEDs
export const CORES_DOS_LEDS = [
    { id: 'azul', nome: 'Azul escuro', cor: '#2f5bff' },
    { id: 'ciano', nome: 'Ciano', cor: '#6ef0ff' },
    { id: 'violeta', nome: 'Violeta', cor: '#b98cff' },
    // roxo escuro, quase índigo: a cor da cena Noite (o tema NightOS)
    { id: 'roxo', nome: 'Roxo escuro', cor: '#5b2bd6' },
    { id: 'magenta', nome: 'Magenta', cor: '#ff4fd8' },
    { id: 'quente', nome: 'Branco quente', cor: '#ffd9a8' },
]

// Cenas prontas do app Varanda: um toque troca tudo de uma vez (com as mesmas transições de sempre).
// luzes: o que a cena liga (apagada = casa apagada); fundo: o degradê da amostra no botão
const TODOS_OS_LEDS = LUZES_DE_LED.map((luz) => luz.id)
export const CENAS_PRONTAS = [
    {
        id: 'aconchego',
        nome: 'Aconchego',
        luzes: { apagada: true, velasAcesas: true, ledsLigados: TODOS_OS_LEDS, corDosLeds: '#ffd9a8' },
        fundo: 'linear-gradient(135deg, #2a1a10 10%, #ffb46b)',
    },
    {
        id: 'cinema',
        nome: 'Cinema',
        luzes: { apagada: true, velasAcesas: true, ledsLigados: [] },
        fundo: 'radial-gradient(circle at 70% 75%, #ff9a3c, #120c08 55%)',
    },
    {
        id: 'neon',
        nome: 'Neon',
        luzes: { apagada: true, velasAcesas: false, ledsLigados: TODOS_OS_LEDS, corDosLeds: '#ff4fd8' },
        fundo: 'linear-gradient(135deg, #14061f 15%, #ff4fd8 70%, #6ef0ff)',
    },
    // a do tema NightOS (ver CenaApagada.js): casa apagada, velas e só uns LEDs de contorno em roxo escuro
    {
        id: 'noite',
        nome: 'Noite',
        luzes: { apagada: true, velasAcesas: true, ledsLigados: ['escada', 'corrimao', 'sofa', 'plantas'], corDosLeds: '#5b2bd6' },
        fundo: 'linear-gradient(135deg, #07051a 20%, #3b1f8f 75%, #5b2bd6)',
    },
    {
        id: 'dia',
        nome: 'Dia',
        luzes: { apagada: false, velasAcesas: true, ledsLigados: [] },
        fundo: 'linear-gradient(135deg, #1d3b5c, #9fd8ff)',
    },
]
