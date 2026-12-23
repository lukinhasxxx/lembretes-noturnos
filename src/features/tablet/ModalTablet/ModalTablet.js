import { VisibilidadePainelContext } from '../../mural'
import './ModalTablet.css'
import Botao from '../componentes/Botao/Botao'
import { useState, useContext, useLayoutEffect, useRef, lazy, Suspense } from 'react'
import '../sistema/temaSistema.css'
import BarraDeTarefas from '../sistema/BarraDeTarefas/BarraDeTarefas'
import WindowBar from '../sistema/WindowBar/WindowBar'
import Config from '../componentes/Config/Config'
import IconeAreaDeTrabalho from '../sistema/IconeAreaDeTrabalho/IconeAreaDeTrabalho'
import { TEMAS } from '../hooks/useTemaSistema'
import { useWallpaperBloqueio } from '../hooks/useWallpaperBloqueio'
import TelaBoot from '../sistema/TelaBoot/TelaBoot'
import TelaBoasVindas from '../sistema/TelaBoasVindas/TelaBoasVindas'
import TelaBloqueio from '../sistema/TelaBloqueio/TelaBloqueio'
import TelaFormatando from '../sistema/TelaFormatando/TelaFormatando'
import CarregandoApp from '../sistema/CarregandoApp/CarregandoApp'
import PixelarJanela from '../sistema/PixelarJanela/PixelarJanela'
import CenaMata from '../sistema/CenaMata/CenaMata'
import MenuDeContexto from '../sistema/MenuDeContexto/MenuDeContexto'
import { useMenuDeContexto } from '../sistema/MenuDeContexto/useMenuDeContexto'
import GerenciadorTarefas from '../componentes/GerenciadorTarefas/GerenciadorTarefas'
import Arquivos from '../componentes/Arquivos/Arquivos'
import Terminal from '../componentes/Terminal/Terminal'
import ModoTerminal, { AvisoStartx } from '../componentes/Terminal/ModoTerminal'
import TelaTexto from '../sistema/TelaTexto/TelaTexto'
import { useAbrirDestino } from '../hooks/useAbrirDestino'
import { useIdioma } from '../../../shared/i18n/Idioma'
import { ESTADOS_SISTEMA } from '../tablet.config'
import { APPS, appDaTela, appsVisiveis } from '../apps.config'
import { IMPORTAR } from '../componentes/Loja/catalogoDaLoja'
import { mudarAtalhoNaAreaDeTrabalho, temAtalhoNaAreaDeTrabalho, useInstalados } from '../componentes/Loja/instalados'
import { useSistemaTablet } from '../contexts/SistemaTablet'
import { useAplicarPacoteDeTema } from '../componentes/PacotesDeTema/useAplicarPacoteDeTema'

// jogos: cada um vira um arquivo à parte, baixado só quando a pessoa abre o jogo pela primeira vez
// (o código deles e o chess.js não pesam na abertura do site). Na 1ª abertura o "Abrindo..." (CarregandoApp)
// fica pelo menos ESPERA_MINIMA_CARREGANDO_MS na tela, mesmo se o arquivo chegar antes: assim ele não vira um pisco
const ESPERA_MINIMA_CARREGANDO_MS = 450
const comEsperaMinima = (importar, espera = ESPERA_MINIMA_CARREGANDO_MS) => () => Promise.all([
    importar(),
    new Promise((resolver) => setTimeout(resolver, espera)),
]).then(([modulo]) => modulo)
// (os jogos vêm da Loja: o import é o mesmo que ela usa para instalar, ver Loja/catalogoDaLoja.js)
const JogoSudoku = lazy(comEsperaMinima(IMPORTAR.app_sudoku))
const JogoXadrez = lazy(comEsperaMinima(IMPORTAR.app_xadrez))
const JogoDoom = lazy(comEsperaMinima(IMPORTAR.app_doom))
const Loja = lazy(comEsperaMinima(() => import('../componentes/Loja/Loja')))
const Navegador = lazy(comEsperaMinima(() => import('../componentes/Navegador/Navegador')))
// a Varanda abre com um "Abrindo..." mais longo (~1,4s): dá tempo de tudo carregar antes de aparecer
const Varanda = lazy(comEsperaMinima(() => import('../componentes/Varanda/Varanda'), 1400))
// TESTE (22/12): pacotes de tema reais
const PacotesDeTema = lazy(comEsperaMinima(IMPORTAR.tema_personalizado))

// os ícones da área de trabalho: os apps do registro (menos os com naAreaDeTrabalho: false) e, no lugar dos jogos,
// a pasta Jogos (abre o Arquivos nela), como no Windows, para a área de trabalho não encher. A pasta fica sempre
// (vazia até instalar algum jogo pela Loja), logo depois da Loja
const PASTA_JOGOS = { id: 'pasta-jogos', nome: 'Jogos', icone: '/imagens/windows/pastaJogosIcone.svg', pasta: ['jogos'] }
const iconesNaAreaDeTrabalho = () => [
    ...appsVisiveis()
        .filter((app) => app.naAreaDeTrabalho !== false && !app.jogo)
        .flatMap((app) => app.id === 'app_loja' ? [app, PASTA_JOGOS] : [app]),
    // jogos que a pessoa mandou para a área de trabalho (botão direito na pasta Jogos)
    ...appsVisiveis().filter((app) => app.jogo && temAtalhoNaAreaDeTrabalho(app.id)),
]

// PixelOS: a hora da mata atrás de cada janela do app de lembretes (0 = manhã, 1 = noite; ver CenaMata.js)
const HORA_DA_MATA_NO_ABOUT = 0
const HORA_DA_MATA_NOS_LEMBRETES = 1

// Modal do tablet: desenha o sistema (área de trabalho, apps, barra, telas do sistema).
// O estado do sistema (ligado/bloqueado..., tela na frente, apps abertos, wallpaper) vem do SistemaTabletProvider,
// o mesmo que o tablet da mesa lê; aqui fica só o que é da interface do modal (texto digitado). O Config.exe fica no componente Config.
const ModalTablet = ({aoSubmeter, validarLigadoDesligado, painelLigadoPermanente, haLembretesSalvos, muralJaTeveLembretes, aoLigarMural, aoMostrarPainel, corNeon, radioLigado, volume, aoMudarVolume, musicaTocando, aoDesligarRadio, indiceMusicaAtual, aoTocarFaixa, musicas, aoAdicionarMusicas, aoRemoverMusica, aoTocarOuPausar, aoProximaMusica, aoMusicaAnterior, aoSintonizarSite}) => {

    const {alterarVisibilidadePainel, textoBotao, mostrarPainel} = useContext(VisibilidadePainelContext)
    const {
        estadoSistema, bloquearSistema, desbloquearSistema, entrarSistema, desligarSistema, reiniciarSistema,
        telaAtiva, appsAbertos, ultimaTela, abrirApp, fecharApp, mostrarTelaDoApp, alternarAppPelaBarra, minimizarApp, minimizarTudo, voltarParaAreaDeTrabalho,
        wallpaperAtual, registrarTelaDoModal, telaDoModal, tema, animacaoJanela, telaDeFundo, trazerFundoParaFrente,
        setDestinoArquivos,
    } = useSistemaTablet()
    // TESTE (22/12): o pacote de tema em uso pinta o tablet (fica guardado no navegador)
    useAplicarPacoteDeTema()
    // instalar ou desinstalar pela Loja redesenha os ícones
    useInstalados()
    const { t } = useIdioma()
    const abrirDestino = useAbrirDestino()
    const [nome, setNome] = useState('')
    // algum app ainda carregando (o "Abrindo..." na tela): os ícones da área de trabalho ficam até ele aparecer
    const [appCarregando, setAppCarregando] = useState(false)
    // bloqueio e o login embaixo dele: imagem sorteada do tema (ou o wallpaper da área de trabalho)
    const wallpaperBloqueio = useWallpaperBloqueio(tema, estadoSistema, wallpaperAtual)
    // centro do ícone do app na barra (em px da tela): a janela minimiza "para dentro" dele e restaura "saindo" dele
    const [origemJanelaX, setOrigemJanelaX] = useState(null)
    // tema do momento em que o tablet abriu: a animação de abrir é escolhida por ele. Se seguisse o tema atual,
    // ir para o noturno com o tablet aberto trocaria a animação e o navegador rodaria ela de novo (o tablet "piscava")
    const [abertura, setAbertura] = useState({ aberto: validarLigadoDesligado, tema })
    if (abertura.aberto !== validarLigadoDesligado) setAbertura({ aberto: validarLigadoDesligado, tema })
    const secaoRef = useRef(null)
    const temaAnteriorRef = useRef(tema)

    // voltando para o Original com o tablet aberto: aí sim ele se materializa de novo (o holograma do CyberOS)
    useLayoutEffect(() => {
        const temaAnterior = temaAnteriorRef.current
        temaAnteriorRef.current = tema
        if (!validarLigadoDesligado || temaAnterior === tema || tema !== TEMAS.padrao) return
        setAbertura({ aberto: true, tema })
        // reinicia as animações da caixa do tablet (e da "pele" ::after), mesmo se o data-tema já era o do Original
        const quadro = requestAnimationFrame(() => {
            const secao = secaoRef.current
            secao?.getAnimations({ subtree: true })
                .filter((animacao) => animacao.effect?.target === secao)
                .forEach((animacao) => { animacao.cancel(); animacao.play() })
        })
        return () => cancelAnimationFrame(quadro)
    }, [tema, validarLigadoDesligado])

    useLayoutEffect(() => {
        if (!animacaoJanela || !telaDoModal) return
        const botao = telaDoModal.querySelector(`[data-app="${animacaoJanela.idDoApp}"]`)
        if (!botao) return
        // o modal pode estar escalado: converte de px da página para px da tela
        const caixaTela = telaDoModal.getBoundingClientRect()
        const escala = caixaTela.width / telaDoModal.offsetWidth || 1
        const caixaBotao = botao.getBoundingClientRect()
        setOrigemJanelaX((caixaBotao.left + caixaBotao.width / 2 - caixaTela.left) / escala)
    }, [animacaoJanela, telaDoModal])

    // classe da animação de minimizar/restaurar da janela de um app (vazia quando ela não está animando)
    const classeAnimacaoJanela = (idDoApp) =>
        animacaoJanela?.idDoApp === idDoApp ? `janela-${animacaoJanela.tipo}` : ''

    // tela desenhada: a da frente e, durante a animação, também a outra (ver animacaoJanela no useAreaDeTrabalho);
    // com uma janela flutuante na frente (Gerenciador de Tarefas), também a de trás dela
    const telaVisivel = (tela) => telaAtiva === tela || animacaoJanela?.tela === tela || telaDeFundo === tela

    // TTY (o tema sem interface): no lugar da área de trabalho e da barra, o terminal na tela inteira e a faixa do
    // startx. Os apps continuam abrindo (em tela cheia, por cima)
    const semInterface = tema === TEMAS.terminal
    // o rádio da varanda para o terminal (o comando radio e o abrir das músicas)
    const radio = {
        musicas, indiceAtual: indiceMusicaAtual, tocando: musicaTocando, ligado: radioLigado, volume,
        tocarFaixa: aoTocarFaixa, tocarOuPausar: aoTocarOuPausar, proxima: aoProximaMusica, anterior: aoMusicaAnterior,
        mudarVolume: aoMudarVolume, desligar: aoDesligarRadio,
        // RASCUNHO: o navegador avisa quando um site de música está aberto (o rádio da cena acende com ele)
        sintonizarSite: aoSintonizarSite,
    }

    // janela de app aberto que não está na frente (minimizada ou atrás de outra): continua montada, só escondida.
    // Assim ela volta como estava — rolagem, texto digitado, partida dos jogos. Fechar o app desmonta (começa do zero)
    const telaGuardada = (tela) => {
        const dono = appDaTela(tela)
        return Boolean(dono) && appsAbertos.includes(dono) && ultimaTela[dono] === tela
    }
    // Suspense: enquanto o arquivo de um jogo ainda está baixando (só na 1ª vez), mostra o "Abrindo..." no lugar
    const guardar = (tela, janela) => (telaVisivel(tela) || telaGuardada(tela)) && (
        // "contents": a caixa em volta não existe para o layout; escondida, sai da tela sem desmontar
        <div key={tela} style={{ display: telaVisivel(tela) ? 'contents' : 'none' }}>
            <Suspense fallback={<CarregandoApp app={APPS[appDaTela(tela)]} aoCarregar={setAppCarregando} />}>{janela}</Suspense>
        </div>
    )

    // botão direito (ou segurar o dedo) na tela do tablet: o menu do sistema no lugar do do navegador.
    // Barra de tarefas → Gerenciador de Tarefas; área de trabalho vazia → Atualizar, Personalizar e o Gerenciador;
    // dentro das janelas, do menu iniciar e dos pop-ups da barra, nada (os campos de texto mantêm o do navegador)
    const itemGerenciador = {
        rotulo: t('contexto.gerenciador'),
        icone: APPS.app_gerenciador.icone,
        aoEscolher: () => abrirApp('app_gerenciador', APPS.app_gerenciador.telaInicial),
    }
    // "Atualizar": os ícones piscam, como no Windows (não muda nada de verdade)
    const atualizarAreaDeTrabalho = () => telaDoModal?.querySelector('.icones-area-de-trabalho')
        ?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' })
    const itensDoMenu = (alvo) => {
        // no TTY não tem menu do sistema (nem área de trabalho para personalizar)
        if (estadoSistema !== ESTADOS_SISTEMA.areaDeTrabalho || semInterface) return null
        if (alvo.closest('.menu-iniciar, .painel-bandeja, .balao-notificacao')) return null
        if (alvo.closest('.barra-de-tarefas')) {
            return [
                itemGerenciador,
                { separador: true },
                { rotulo: t('contexto.mostrarAreaDeTrabalho'), aoEscolher: minimizarTudo },
            ]
        }
        const areaDeTrabalhoNaTela = telaAtiva === 'desktop' || telaDeFundo === 'desktop'
        // jogo instalado: na pasta Jogos (janela do Arquivos) manda para a área de trabalho; no ícone, tira de lá
        const itemDoArquivos = alvo.closest('.arquivos-item[data-item^="atalho-"]')
        const jogoNoArquivos = itemDoArquivos && APPS[itemDoArquivos.dataset.item.slice('atalho-'.length)]
        if (jogoNoArquivos?.jogo) {
            const comAtalho = temAtalhoNaAreaDeTrabalho(jogoNoArquivos.id)
            return [
                { rotulo: 'Abrir', icone: jogoNoArquivos.icone, aoEscolher: () => abrirApp(jogoNoArquivos.id, jogoNoArquivos.telaInicial) },
                { separador: true },
                comAtalho
                    ? { rotulo: 'Tirar da área de trabalho', aoEscolher: () => mudarAtalhoNaAreaDeTrabalho(jogoNoArquivos.id, false) }
                    : { rotulo: 'Enviar para a área de trabalho', aoEscolher: () => mudarAtalhoNaAreaDeTrabalho(jogoNoArquivos.id, true) },
            ]
        }
        const jogoNoIcone = areaDeTrabalhoNaTela && !alvo.closest('.janela-flutuante') && APPS[alvo.closest('[data-app]')?.dataset.app]
        if (jogoNoIcone?.jogo) {
            return [
                { rotulo: 'Abrir', icone: jogoNoIcone.icone, aoEscolher: () => abrirApp(jogoNoIcone.id, jogoNoIcone.telaInicial) },
                { separador: true },
                { rotulo: 'Excluir ícone', aoEscolher: () => mudarAtalhoNaAreaDeTrabalho(jogoNoIcone.id, false) },
            ]
        }
        if (areaDeTrabalhoNaTela && alvo.closest('.area-de-trabalho') && !alvo.closest('.janela-flutuante')) {
            return [
                { rotulo: t('contexto.atualizar'), aoEscolher: atualizarAreaDeTrabalho },
                { rotulo: t('contexto.personalizar'), icone: APPS.app_config.icone, aoEscolher: () => abrirDestino({ categoria: 'personalizacao' }) },
                { separador: true },
                itemGerenciador,
            ]
        }
        return null
    }
    const menuDeContexto = useMenuDeContexto(itensDoMenu)

    const aoSalvar = (evento) => {
        evento.preventDefault()
        aoSubmeter(nome)
        setNome('')
};






    return (
        <div>
            <section
                ref={secaoRef}
                className={`secao-tablet-modal${validarLigadoDesligado ? ' secao-tablet-modal-aberta' : ''}`}
                // cada tema abre o tablet do seu jeito (ModalTablet.css → secao-tablet-modal-aberta)
                data-tema={abertura.tema}
                // formato do holograma ao se materializar (ModalTablet.css → secao-tablet-modal-aberta::after)
                style={{ '--mascara-tablet-modal': `url(${process.env.PUBLIC_URL}/imagens/tabletModal.png)` }}
            >

            <div className="handle"></div>

                <img className='tablet-modal' src={ process.env.PUBLIC_URL + '/imagens/tabletModal.png'}
                style={{display: validarLigadoDesligado ? "" : " none" }}
                alt='Modal do tablet'
            />
    {/* registrarTelaDoModal: o espelho do tablet da mesa copia o HTML desta tela */}
    <div
        className='tablet-tela'
        data-tema={tema}
        ref={registrarTelaDoModal}
        style={origemJanelaX !== null ? { '--origem-janela-x': `${origemJanelaX}px` } : undefined}
        {...menuDeContexto.eventos}
    >
            {/* PixelOS: a janela pixela ao minimizar e despixela ao abrir/restaurar */}
            {tema === TEMAS.pixel && <PixelarJanela animacao={animacaoJanela} tela={telaDoModal} />}
            <div 
                className='area-de-trabalho' 
                style={{ backgroundImage: `url(${wallpaperAtual})` }}
                // clicar no que está atrás da janela flutuante traz aquilo para a frente (como no Windows)
                onPointerDownCapture={(evento) => {
                    if (telaDeFundo && !evento.target.closest('.janela-flutuante')) trazerFundoParaFrente()
                }}
            >


            
                {/* aqui manda a partir da area de trabalho */}
                {/* icone */}
                {/* ícones da área de trabalho: um para cada app do registro (apps.config.js), na ordem dele, em grade
                    (desce 3 e vai para a direita). App novo aparece aqui sozinho; naAreaDeTrabalho: false fica de fora */}
                {/* TTY: o terminal no lugar dos ícones. Fica montado com um app aberto por cima (escondido), para
                    voltar com tudo o que já estava escrito */}
                {semInterface && estadoSistema === ESTADOS_SISTEMA.areaDeTrabalho && (
                    <div style={{ display: telaVisivel('desktop') ? 'contents' : 'none' }}>
                        <ModoTerminal ativo={telaAtiva === 'desktop'} radio={radio} />
                    </div>
                )}

                {(telaVisivel('desktop') || appCarregando) && !semInterface && (
                    <div className='icones-area-de-trabalho'>
                        {iconesNaAreaDeTrabalho().map((item) => (
                            <IconeAreaDeTrabalho
                                key={item.id}
                                idDoApp={item.pasta ? undefined : item.id}
                                icone={item.icone}
                                nome={item.pasta ? item.nome : `${item.nome}.exe`}
                                alt={`Abrir ${item.nome}`}
                                aoAbrir={() => {
                                    if (!item.pasta) return abrirApp(item.id, item.telaInicial)
                                    setDestinoArquivos(item.pasta)
                                    abrirApp('app_arquivos', APPS.app_arquivos.telaInicial)
                                }}
                            />
                        ))}
                    </div>
                )}

                {/* janelas dos apps: guardar() deixa a janela montada (escondida) enquanto o app está aberto */}
                {guardar('doom.exe', (
                    <JogoDoom
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_doom')}
                    />
                ))}

                {guardar('xadrez.exe', (
                    <JogoXadrez
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_xadrez')}
                    />
                ))}

                {guardar('sudoku.exe', (
                    <JogoSudoku
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_sudoku')}
                    />
                ))}

                {guardar('navegador.exe', (
                    <Navegador
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_navegador')}
                        radio={radio}
                    />
                ))}
                {guardar('loja.exe', (
                    <Loja
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_loja')}
                    />
                ))}

                {guardar('gerenciador.exe', (
                    <GerenciadorTarefas
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_gerenciador')}
                        radioLigado={radioLigado}
                        aoDesligarRadio={aoDesligarRadio}
                    />
                ))}

                {/* explorador: as pastas do sistema (abrir uma música toca no rádio da varanda) */}
                {guardar('arquivos.exe', (
                    <Arquivos
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_arquivos')}
                        indiceMusicaAtual={indiceMusicaAtual}
                        musicaTocando={musicaTocando}
                        aoTocarFaixa={aoTocarFaixa}
                        musicas={musicas}
                        aoAdicionarMusicas={aoAdicionarMusicas}
                        aoRemoverMusica={aoRemoverMusica}
                    />
                ))}

                {/* prompt de comando: as mesmas pastas do Arquivos, por comandos (ver Terminal/comandos.js) */}
                {guardar('terminal.exe', (
                    <Terminal
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_terminal')}
                        radio={radio}
                    />
                ))}

                {/* as luzes da varanda (só existe no teste da cena apagada) */}
                {APPS.app_varanda && guardar('varanda.exe', (
                    <Varanda
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_varanda')}
                    />
                ))}

                {/* TESTE (22/12): pacotes de tema reais */}
                {guardar('pacotes.exe', (
                    <PacotesDeTema
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_pacotes_de_tema')}
                    />
                ))}

                {/* app de fato */}
                {guardar('config.exe', (
                    <Config
                        fecharApp={fecharApp}
                        minimizarApp={minimizarApp}
                        classeAnimacao={classeAnimacaoJanela('app_config')}
                        radioLigado={radioLigado}
                        corNeon={corNeon}
                        volume={volume}
                        aoMudarVolume={aoMudarVolume}
                        musicaTocando={musicaTocando}
                        aoDesligarRadio={aoDesligarRadio}
                    />
                ))}

                {/* APP de fato */}
                { guardar('lembretes.exe', (

        <div className={`janela-lembretes ${classeAnimacaoJanela('app_lembretes')}`} >

                <WindowBar
                fecharApp = {fecharApp}
                minimizarApp = {minimizarApp}
                idDoAppPraFechar = 'app_lembretes'
                escura={tema === TEMAS.noturno}
                >
                    <div className='janela-pro-about' onClick={
                        ()=> {
                           const proximaTela = 'about.exe';
                            mostrarTelaDoApp('app_lembretes', proximaTela)
                            }} >
                            <p>About</p>
                    </div>
                </WindowBar>

                    {/* PixelOS: a mata atrás, de noite (lembretes noturnos); o About fica de manhã */}
                    {tema === TEMAS.pixel && <CenaMata className='cena-janela' hora={HORA_DA_MATA_NOS_LEMBRETES} />}

                    <form onSubmit={aoSalvar}>
     
                    <h2>Deixe seu lembrete para ser incluído no painel.</h2>
                <div className='grupo-painel'>
                        <textarea
                            className='area-texto'
                            required={true}
                            placeholder='Digite sua mensagem'
                            value= {nome}
                            onChange={evento => setNome(evento.target.value)}
                            name='mensagem'
                            maxLength={150}
                            rows={5}
                            >
                        </textarea>
                        
                    { // mural ligado: mostrar/esconder o painel — quando existe algum lembrete ou quando o mural já teve
                      // lembretes nesta sessão e eles foram apagados (sem nunca ter tido, ex.: depois de reiniciar o
                      // tablet com o mural vazio, o botão não aparece)
                        painelLigadoPermanente === true && (haLembretesSalvos || muralJaTeveLembretes) && (
                        <div className='mostrar-e-esconder'
                            onClick={()=>{
                                // reexibindo o painel escondido: no celular em pé a cena vai até ele
                                if (!mostrarPainel) aoMostrarPainel()
                                alterarVisibilidadePainel()}
                                    }>
                            <div className='botao-mostrar-esconder-painel' ><p>{textoBotao}</p>
                            </div>
                        </div>
                        )
                    }
                    { // mural ainda desligado, mas há lembretes salvos (ex.: depois do F5): liga com a animação
                        painelLigadoPermanente === false && haLembretesSalvos && (
                        <div className='mostrar-e-esconder'
                            onClick={()=>{aoLigarMural()}
                                    }>
                            <div className='botao-mostrar-esconder-painel' ><p>Mostrar painel</p>
                            </div>
                        </div>
                        )
                    }
                </div>

                    <Botao className='botao-lembrete' data-text = "Enviar lembrete" >Enviar lembrete</Botao>
                </form>
        </div>

            ))}
            {guardar('about.exe', (
                 <div className={`about ${classeAnimacaoJanela('app_lembretes')}`} >

                {/* Janela superior */}
    <WindowBar 
    idDoAppPraFechar = 'app_lembretes'
    fecharApp = {fecharApp}
    minimizarApp = {minimizarApp}
    escura={tema === TEMAS.noturno}
    >
    <div className= 'janela-pro-lembrete' 
        onClick={
            ()=> {
                const proximaTela = 'lembretes.exe';
                mostrarTelaDoApp('app_lembretes', proximaTela)
                    }} >
                <p>Lembretes</p> 
        </div>
    </WindowBar>

            {tema === TEMAS.pixel && <CenaMata className='cena-janela' hora={HORA_DA_MATA_NO_ABOUT} />}

            <div className='tela-about'>
                        <h2>Sobre o projeto</h2>
                        <p>Olá, esse é o <strong className='strong-about' >Lembretes Noturnos</strong></p>
                        <p>Este projeto foi feito utilizando React e tem como finalidade a interação com diversos itens da cena<br></br><br></br>
                           No momento, é possível interagir com:    
                        </p>
                    <div className='listas-desordenadas-about' >
                        <ul>
                            <li>
                                O tablet em cima da mesa
                            </li>
                            <li>
                                Com as notas dentro painel, fixar, desfixar etc.
                            </li>
                            <li>
                                Parcialmente com o sistema do tablet
                            </li>
                            <li>Interagir com o rádio e com o player</li>
                            <li>Também é possível movimentar o tablet e o player de rádio livremente</li>
                        </ul>
                    </div>
                <div>Para adicionar uma nota, você pode navegar na aba no canto superior esquerdo da página ou
                    <div className='abrir-lembrete' 
                    onClick={()=> {
                        const proximaTela = 'lembretes.exe';
                        mostrarTelaDoApp('app_lembretes', proximaTela)
                            }}> clicar aqui
                    </div>
                 </div>
            </div>
        </div>))}
    </div>

    {/* TTY: no lugar da barra, a faixa com o caminho de volta para a interface (sempre à vista) */}
    {semInterface ? <AvisoStartx /> : (
    <BarraDeTarefas
        appsAbertos={appsAbertos}
        aoClicarNoApp={alternarAppPelaBarra}
        aoAbrirApp={(idDoApp) => abrirApp(idDoApp, APPS[idDoApp].telaInicial)}
        aoBloquear={bloquearSistema}
        aoDesligar={desligarSistema}
        aoReiniciar={reiniciarSistema}
        aoVoltarParaAreaDeTrabalho={voltarParaAreaDeTrabalho}
        aoMostrarAreaDeTrabalho={minimizarTudo}
    />
    )}

        {/* boot, tela do usuário e bloqueio cobrem a tela inteira (área de trabalho + barra de tarefas).
            Bloqueado: a tela de login já fica montada embaixo e a de bloqueio (por cima) sai revelando ela.
            TTY: as boas-vindas e o encerrar viram texto (o boot também, ver TelaBoot) */}
        {estadoSistema === ESTADOS_SISTEMA.ligando && <TelaBoot />}
        {estadoSistema === ESTADOS_SISTEMA.boasVindas && (semInterface ? <TelaTexto etapa='login' /> : <TelaBoasVindas wallpaper={wallpaperAtual} />)}
        {(estadoSistema === ESTADOS_SISTEMA.bloqueado
            || estadoSistema === ESTADOS_SISTEMA.login
            || estadoSistema === ESTADOS_SISTEMA.entrando) && (
            <TelaBoasVindas
                wallpaper={wallpaperBloqueio}
                etapa={estadoSistema === ESTADOS_SISTEMA.entrando ? 'aguarde' : 'login'}
                aoEntrar={entrarSistema}
            />
        )}
        {estadoSistema === ESTADOS_SISTEMA.bloqueado && (
            <TelaBloqueio wallpaper={wallpaperBloqueio} aoDesbloquear={desbloquearSistema} />
        )}
        {estadoSistema === ESTADOS_SISTEMA.desligando && (semInterface ? <TelaTexto etapa='desligando' /> : <TelaBoasVindas wallpaper={wallpaperAtual} etapa='desligando' />)}
        {estadoSistema === ESTADOS_SISTEMA.reiniciando && (semInterface ? <TelaTexto etapa='reiniciando' /> : <TelaBoasVindas wallpaper={wallpaperAtual} etapa='reiniciando' />)}
        {estadoSistema === ESTADOS_SISTEMA.apagado && <div className='tela-sistema-apagada' />}
        {estadoSistema === ESTADOS_SISTEMA.formatando && <TelaFormatando />}

        {menuDeContexto.menu && <MenuDeContexto menu={menuDeContexto.menu} aoFechar={menuDeContexto.fecharMenu} />}

    </div>
            </section>
    </div>

    )
}

export default ModalTablet
