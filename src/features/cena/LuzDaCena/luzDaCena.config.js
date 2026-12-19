// Luz da cena (experimental, só com ?luz no endereço).
// Cada zona é uma luz macia em forma de elipse pintada por cima do vídeo com um modo de mistura:
// a cor não cobre a cena, ela "tinge" a luz que o vídeo já tem (e a chama continua tremendo por baixo).

// Zonas em pixels da arte (frame 1920x1080), medidas no poster-cena.jpg.
// centro = onde a luz é mais forte; raio = até onde ela chega (horizontal x, vertical y).
// Para ajustar uma zona: mude o centro/raio aqui e confira com ?luz no endereço.
// A ordem importa: as zonas de baixo são pintadas por cima das de cima (véus escuros primeiro, luzes depois).
export const ZONAS_DE_LUZ = {
    // véu grande sobre a varanda (esquerda e meio), sumindo antes da cidade: escurece sem apagar a cidade
    varanda: { centro: { x: 720, y: 640 }, raio: { x: 920, y: 660 } },
    // clarão em volta da vela da mesinha (livro, xícara, tampo da mesa)
    velaMesa: { centro: { x: 1050, y: 855 }, raio: { x: 210, y: 140 } },
    // almofadas e manta do sofá, onde a vela e as lanternas batem
    sofa: { centro: { x: 1040, y: 735 }, raio: { x: 390, y: 175 } },
    // chão molhado e tapete na frente do sofá
    chao: { centro: { x: 1050, y: 990 }, raio: { x: 470, y: 130 } },
    // lanterna grande da esquerda e os degraus molhados em volta
    lanternaGrande: { centro: { x: 225, y: 900 }, raio: { x: 200, y: 150 } },
    // as duas lanternas do degrau da porta e o chão da entrada
    lanternasPorta: { centro: { x: 440, y: 765 }, raio: { x: 270, y: 110 } },
    // o bar lá dentro, visto pela porta
    portaBar: { centro: { x: 400, y: 430 }, raio: { x: 230, y: 330 } },
    // as duas velas da direita e a mesinha do canto
    velasDireita: { centro: { x: 1725, y: 960 }, raio: { x: 190, y: 140 } },
    // lado direito do sofá e o chão perto do parapeito, onde bate a luz da cidade
    reflexoCidade: { centro: { x: 1430, y: 830 }, raio: { x: 460, y: 300 } },
    // tampo da mesinha redonda, embaixo do tablet (a mesa é do vídeo; o tablet fica por cima da camada)
    mesinhaTablet: { centro: { x: 1234, y: 895 }, raio: { x: 130, y: 75 } },
    // degrau e chão embaixo do rádio
    chaoRadio: { centro: { x: 475, y: 900 }, raio: { x: 230, y: 100 } },
}

// Luzes dos objetos: valem em qualquer tema e dependem do estado da cena (vindo do App.js).
// Cada uma recebe o estado e devolve a luz da zona (mesmo formato dos temas), ou nada para ficar apagada.
// Se o tema também usa a zona, a luz do objeto ganha.
export const LUZES_DOS_OBJETOS = {
    // a tela do tablet acesa joga um ciano fraco no tampo da mesinha
    // fraco e pequeno de propósito: forte, o screen vira névoa cinza; e soft-light deixa a madeira verde-oliva
    mesinhaTablet: () => ({ cor: '#4fc8ff', forca: 0.14, mistura: 'screen' }),
    // rádio tocando: o neon dele (a cor escolhida no tablet) reflete nos brilhos do chão molhado
    chaoRadio: ({ radioLigado, corRadio }) =>
        radioLigado && { cor: corRadio, forca: 0.85, mistura: 'soft-light', respira: true },
}

// Temas: para cada zona, a cor da luz, a força (0 a 1), o modo de mistura e se ela respira junto da chama.
// Zona que não aparece no tema fica apagada (força 0).
// mistura: 'soft-light' tinge sem clarear muito; 'screen' soma luz (bom perto da chama).
// A cor e a força trocam com transição suave; a mistura não (ela troca na hora, por isso é melhor manter igual
// entre temas para a mesma zona).
// Para criar um tema: copie um bloco, troque o nome e as cores, e ele aparece sozinho no seletor.
export const TEMAS_DA_CENA = {
    // a cena como ela é, sem luz extra
    noite: {
        nome: 'Noite neon',
        zonas: {},
    },
    // velas e lanternas mais fortes e âmbar; o sofá e o chão ganham esse calor
    aconchego: {
        nome: 'Aconchego',
        zonas: {
            velaMesa: { cor: '#ff9d3c', forca: 0.4, mistura: 'screen', respira: true },
            sofa: { cor: '#ffb062', forca: 0.75, mistura: 'soft-light', respira: true },
            chao: { cor: '#ff9a48', forca: 0.65, mistura: 'soft-light' },
            lanternaGrande: { cor: '#ff9d3c', forca: 0.35, mistura: 'screen', respira: true },
            lanternasPorta: { cor: '#ffa64d', forca: 0.6, mistura: 'soft-light', respira: true },
            portaBar: { cor: '#ffb36b', forca: 0.45, mistura: 'soft-light' },
            velasDireita: { cor: '#ff9d3c', forca: 0.35, mistura: 'screen', respira: true },
        },
    },
    // mais fria e escura; o reflexo vira o azul da cidade e as velas ficam tímidas (o véu da varanda cobre
    // as chamas; as zonas de vela do Aconchego ficam de fora)
    madrugada: {
        nome: 'Madrugada',
        zonas: {
            varanda: { cor: '#34407a', forca: 0.55, mistura: 'multiply' },
            reflexoCidade: { cor: '#5b8cff', forca: 0.8, mistura: 'soft-light' },
            sofa: { cor: '#6f8fff', forca: 0.45, mistura: 'soft-light' },
            chao: { cor: '#4f7dff', forca: 0.6, mistura: 'soft-light' },
            lanternasPorta: { cor: '#6f8fff', forca: 0.35, mistura: 'soft-light' },
        },
    },
}

// Tema usado com ?luz sem valor (ou com um nome que não existe)
export const TEMA_INICIAL = 'aconchego'
