// Configurações do sistema do tablet. Trocar aqui muda em todo lugar.

// nome provisório do sistema e do usuário (nomes próprios: não são traduzidos)
export const SISTEMA = {
    nome: 'CyberOS',
    usuario: 'Visitor',
}

// nome do sistema em cada tema: o padrão é o CyberOS; com o tema noturno ele vira NightOS, com o pixel, PixelOS
export const NOME_SISTEMA_POR_TEMA = {
    padrao: SISTEMA.nome,
    noturno: 'NightOS',
    pixel: 'PixelOS',
    // o tema sem interface: o tablet inteiro vira só texto (ver Terminal/ModoTerminal.js)
    terminal: 'TerminalOS',
    // o que vem da Loja (ver componentes/Loja)
    personalizado: 'CustomOS',
}

// por onde o tablet passa: desligado → ligando (boot) → boasVindas → areaDeTrabalho
// bloquear (menu iniciar): areaDeTrabalho → bloqueado → (arrastar/clicar) login → (Entrar) entrando → areaDeTrabalho
// desligar (menu iniciar): areaDeTrabalho → desligando → apagado → desligado (o modal fecha)
// reiniciar (menu iniciar): areaDeTrabalho → reiniciando → apagado → ligando → (segue como o boot)
// formatar (Config → Sistema): areaDeTrabalho → formatando (a tela do tema apaga tudo e recarrega a página;
// depois o tablet abre sozinho e dá o boot, como no primeiro acesso)
export const ESTADOS_SISTEMA = {
    desligado: 'desligado',
    ligando: 'ligando',
    boasVindas: 'boasVindas',
    areaDeTrabalho: 'areaDeTrabalho',
    bloqueado: 'bloqueado',
    login: 'login',
    entrando: 'entrando',
    desligando: 'desligando',
    reiniciando: 'reiniciando',
    apagado: 'apagado',
    formatando: 'formatando',
}

// quanto tempo a tela de formatação de cada tema fica apagando os "arquivos" (antes do "pronto" e do recarregar)
export const DURACAO_FORMATANDO_MS = 5200

// tempos de cada tela (as animações do CSS acompanham esses valores)
export const DURACAO_BOOT_MS = 3500
// depois que a animação do boot termina, a barrinha continua "carregando" por um tempo sorteado
// entre o mínimo e o máximo: cada vez que liga demora um pouco diferente, como um carregamento de verdade.
// A barrinha já aparece ~0,75s antes do fim da animação, então ela fica na tela entre ~1,25s e ~2s.
export const DURACAO_BOOT_EXTRA_MINIMA_MS = 500
export const DURACAO_BOOT_EXTRA_MAXIMA_MS = 1250
// o boot do PixelOS é um desenho só, mais longo (a janela carrega, desce e vira o "O" do nome); depois dele o nome
// fica um pouco parado na tela antes das boas-vindas
export const DURACAO_BOOT_PIXEL_MS = 5200
export const DURACAO_BOOT_PIXEL_PARADO_MS = 700
export const DURACAO_BOAS_VINDAS_MS = 2500
// TTY (o tema sem interface): o boot é só texto, linha por linha, e as boas-vindas viram o "login:" do terminal
export const DURACAO_BOOT_TEXTO_MS = 2600
export const DURACAO_LOGIN_TEXTO_MS = 1300
// depois do "Entrar" na tela de login: spinner com "Aguarde..." até voltar para a área de trabalho
export const DURACAO_ENTRANDO_MS = 1500
// "Desligando..." / "Reiniciando...": spinner na tela (o conteúdo apaga no fim, ver DURACAO_SUMINDO_MS)
export const DURACAO_ENCERRANDO_MS = 2500
// fim do "Desligando..."/"Reiniciando...": o conteúdo apaga até sobrar só o preto (faz parte da duração acima)
export const DURACAO_SUMINDO_MS = 500
// tela preta entre desligar e fechar o modal / entre reiniciar e o boot
export const DURACAO_TELA_APAGADA_MS = 800

// ---------- espelho no tablet da mesa ----------

// tamanho real da imagem do tablet da mesa (public/imagens/tabletPNG.png)
export const IMAGEM_TABLET_MESA = { largura: 974, altura: 443 }

// cantos da tela (o "vidro") dentro dessa imagem, em px da imagem, medidos no Paint.
// O tablet está deitado em perspectiva, então a tela é um quadrilátero torto, não um retângulo.
export const CANTOS_TELA_TABLET_MESA = {
    cimaEsquerda: [331, 47],
    cimaDireita: [875, 172],
    baixoDireita: [669, 361],
    baixoEsquerda: [92, 187],
}

// resolução "interna" do espelho, a mesma da tela do modal: o espelho é desenhado nesse tamanho
// e depois entortado (corner pin) para caber nos cantos acima
export const TELA_ESPELHO = { largura: 666, altura: 389 }
