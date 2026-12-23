import './Config.css'
import { useEffect, useRef, useState } from 'react'
import WindowBar from '../../sistema/WindowBar/WindowBar'
import BotaoUpload from '../BotaoUpload/BotaoUpload'
import SecaoTemas from '../BotaoTema/SecaoTemas'
import WallpaperEspecial from '../WallpaperEspecial/WallpaperEspecial'
import SecaoResolucao from '../SecaoResolucao/SecaoResolucao'
import SecaoIdioma from '../SecaoIdioma/SecaoIdioma'
import SobreSistema from '../SobreSistema/SobreSistema'
import Calendario from '../../sistema/Calendario/Calendario'
import { IconeCena, IconePersonalizacao, IconeSistema, IconeSobre } from './IconesConfig'
import { TEMAS } from '../../hooks/useTemaSistema'
import { useDataAtual } from '../../hooks/useDataAtual'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { useIdioma } from '../../../../shared/i18n/Idioma'
import { aleatorioEntre } from '../../../../shared/utils/aleatorio'
import SecaoFormatar from '../SecaoFormatar/SecaoFormatar'
import CenaMata from '../../sistema/CenaMata/CenaMata'
import { WALLPAPERS_PRONTOS } from '../../wallpapers.config'
import { useLuzesDaCasa, CENA_APAGADA_DISPONIVEL } from '../../../cena/LuzesDaCasa/LuzesDaCasa'
import { BRILHO_DA_TELA } from '../../../cena/CenaApagada/cenaApagada.config'

// horaNaMata: no PixelOS, o fundo de cada categoria é a mata numa hora do dia (0 manhã → 1 noite): o Config
// vai anoitecendo de uma categoria para a outra. luz: o nome dessa hora, que o CSS usa para as cores da página
// (papel, letras, botões, menu e barra de cima)
const CATEGORIAS = [
    { id: 'personalizacao', nome: 'Personalização', frase: 'Deixe o tablet com a sua cara.', Icone: IconePersonalizacao, horaNaMata: 0, luz: 'manha' },
    { id: 'cena', nome: 'Cena', frase: 'Ajuste o que está à sua volta na varanda.', Icone: IconeCena, horaNaMata: 0.35, luz: 'tarde' },
    { id: 'sistema', nome: 'Sistema', frase: 'Tela, data e hora, idioma e formatar.', Icone: IconeSistema, horaNaMata: 0.65, luz: 'anoitecer' },
    { id: 'sobre', nome: 'Sobre', frase: 'O que roda neste tablet.', Icone: IconeSobre, horaNaMata: 1, luz: 'noite' },
]

// cabeçalho de cada categoria: nome e uma frase (a página nunca começa "vazia")
const Cabecalho = ({ categoria }) => (
    <header className='config-cabecalho'>
        <h2>{categoria.nome}</h2>
        <p>{categoria.frase}</p>
    </header>
)

// miniatura do próprio tablet com o wallpaper e o tema atuais: muda na hora quando a pessoa troca
const PreviaTablet = ({ wallpaper }) => (
    <div className='config-previa' aria-hidden='true'>
        <div className='config-previa-tela' style={{ backgroundImage: `url(${wallpaper})` }}>
            <div className='config-previa-janela' />
            <div className='config-previa-barra' />
        </div>
    </div>
)

const Personalizacao = () => {
    const {
        wallpaperAtual, previa, selecionarPreset, lidarComMudancas, voltarParaWallpaperPadrao,
        tema, temasDisponiveis, destacarTemas, setDestacarTemas, destacarWallpaper, setDestacarWallpaper, abrirApp,
    } = useSistemaTablet()
    const [galeriaAberta, setGaleriaAberta] = useState(false)
    // wallpaper escolhido: a miniatura pulsa ~0,35 s e só então troca (nada no sistema é instantâneo)
    const [aplicando, setAplicando] = useState(null)
    const escolherWallpaper = (src) => {
        if (aplicando) return
        setAplicando(src)
        setTimeout(() => {
            selecionarPreset(src)
            setAplicando(null)
        }, 350)
    }
    const tituloGaleriaRef = useRef(null)

    // veio da notificação de wallpaper: abre a galeria e rola até ela
    useEffect(() => {
        if (!destacarWallpaper) return
        setGaleriaAberta(true)
        const titulo = tituloGaleriaRef.current
        const janela = titulo?.closest('.janela-configuracao-led')
        if (janela) janela.scrollTo({ top: titulo.offsetTop - 12, behavior: 'smooth' })
        setDestacarWallpaper(false)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [destacarWallpaper])

    return (
        <>
            <PreviaTablet wallpaper={wallpaperAtual} />

            <h3 className='texto-wallpaper'>Adicione seu próprio wallpaper</h3>
            <BotaoUpload previa={previa} lidarComMudancas={lidarComMudancas} aoVoltarParaPadrao={voltarParaWallpaperPadrao} />

            <h3 ref={tituloGaleriaRef}>Wallpapers pré-instalados</h3>
            <button
                className='botao-abrir-previa'
                onClick={() => setGaleriaAberta(aberta => !aberta)}
                style={{ boxShadow: galeriaAberta ? '1px 1px 11px #0015ffff' : 'none' }}
            >Wallpapers</button>

            {galeriaAberta && (
                // área da galeria: no noturno, o wallpaper especial aparece no espaço vazio à esquerda dela
                <div className='area-galeria-presets'>
                    <div className='container-galeria-presets'>
                        {WALLPAPERS_PRONTOS.map(wallpaper => (
                            <img
                                onDragStart={(e) => e.preventDefault()}
                                key={wallpaper.id}
                                className={`miniatura-preset ${aplicando === wallpaper.src ? 'aplicando' : ''}`}
                                src={process.env.PUBLIC_URL + (wallpaper.miniatura ?? wallpaper.src)}
                                alt={wallpaper.alt}
                                onClick={() => escolherWallpaper(wallpaper.src)}
                            />
                        ))}
                    </div>
                    {tema === TEMAS.noturno && <WallpaperEspecial aoEscolher={escolherWallpaper} />}
                </div>
            )}

            {/* só aparece depois da "instalação" dos temas (notificação na barra de tarefas) */}
            {temasDisponiveis && (
                <SecaoTemas destacada={destacarTemas} aoTerminarDestaque={() => setDestacarTemas(false)} />
            )}

            {/* tema Personalizado (vem da Loja) em uso: o atalho grande para os pacotes de cores */}
            {tema === TEMAS.personalizado && (
                <button type='button' className='config-botao-personalizar' onClick={() => abrirApp('app_pacotes_de_tema', 'pacotes.exe')}>
                    <strong>Personalizar</strong>
                    <span>Escolha as cores: Dracula, Nord, Tokyo Night e outros pacotes reais</span>
                </button>
            )}
        </>
    )
}

// Rádio na Cena: ligado (mini player aberto) → cor do LED e volume, com um botão para desligar de vez;
// "minimizado" (fechado pelo próprio rádio, mas a música segue) → só o LED está apagado;
// desligado de verdade (sem música) → o rádio inteiro está desligado.
const Cena = ({ radioLigado, musicaTocando, corNeon, volume, aoMudarVolume, aoDesligarRadio }) => (
    <>
        <h3 className='luz-radio'>Luz do rádio</h3>
        {radioLigado && (
            <div className='config-linha'>
                <p className='texto-alterar-luz-radio'>Escolha a cor do LED do rádio:</p>
                <input className='input-cor' type='color' onChange={(evento) => corNeon(evento.target.value)} />
            </div>
        )}
        {!radioLigado && musicaTocando && (
            <p className='aviso-radio-desligado'>
                O led do rádio está <strong>desligado</strong> no momento.<br />
                Para ligar, clique no rádio na escada.
            </p>
        )}
        {!radioLigado && !musicaTocando && (
            <p className='aviso-radio-desligado'>
                O rádio está <strong>desligado</strong> no momento.<br />
                Para ligar, clique no rádio na escada.
            </p>
        )}

        {/* o volume só existe com o rádio ligado */}
        {radioLigado && (
            <>
                <h3>Volume do rádio</h3>
                <div className='config-linha'>
                    <input
                        className='config-volume'
                        type='range'
                        min='0'
                        max='1'
                        step='0.01'
                        value={volume}
                        onChange={(evento) => aoMudarVolume(Number(evento.target.value))}
                        aria-label='Volume do rádio'
                    />
                    <b className='config-valor'>{Math.round(volume * 100)}%</b>
                    {/* desliga de vez (para a música e fecha o player), igual ao botão de desligar do mini player */}
                    <button type='button' className='config-botao' onClick={aoDesligarRadio}>Desligar rádio</button>
                </div>
            </>
        )}
    </>
)

// "Brilho da tela": o brilho do tablet (o modal e a tela da mesa), guardado nas luzes da casa (LuzesDaCasa)
const SecaoBrilho = () => {
    const { brilhoDaTela, setBrilhoDaTela } = useLuzesDaCasa()
    return (
        <>
            <h3>Brilho da tela</h3>
            <div className='config-linha'>
                <input
                    className='config-volume'
                    type='range'
                    min={BRILHO_DA_TELA.minimo}
                    max={BRILHO_DA_TELA.maximo}
                    step='5'
                    value={brilhoDaTela}
                    onChange={(evento) => setBrilhoDaTela(Number(evento.target.value))}
                    aria-label='Brilho da tela'
                />
                <b className='config-valor'>{brilhoDaTela}%</b>
            </div>
        </>
    )
}

// "Sincronizar com Brasília": o tempo que fica girando antes de acertar a hora (sorteado a cada clique)
const SINCRONIZAR_MIN_MS = 500
const SINCRONIZAR_MAX_MS = 1500

const Sistema = () => {
    const { sincronizarHorarioDeBrasilia } = useSistemaTablet()
    const { idioma } = useIdioma()
    const dataAtual = useDataAtual()
    const [sincronizando, setSincronizando] = useState(false)
    const timerRef = useRef(null)
    // calendário do "Alterar": 'fechado' → 'aberto' → 'fechando' (animação) → 'fechado'
    const [calendario, setCalendario] = useState('fechado')
    const areaCalendarioRef = useRef(null)

    useEffect(() => () => clearTimeout(timerRef.current), [])

    // fecha o calendário clicando fora dele (e do botão) ou com Esc
    useEffect(() => {
        if (calendario !== 'aberto') return
        const fechar = () => setCalendario('fechando')
        const aoClicarFora = (evento) => { if (!areaCalendarioRef.current.contains(evento.target)) fechar() }
        const aoTeclar = (evento) => { if (evento.key === 'Escape') fechar() }
        document.addEventListener('mousedown', aoClicarFora)
        document.addEventListener('keydown', aoTeclar)
        return () => {
            document.removeEventListener('mousedown', aoClicarFora)
            document.removeEventListener('keydown', aoTeclar)
        }
    }, [calendario])

    const sincronizar = () => {
        if (sincronizando) return
        setSincronizando(true)
        timerRef.current = setTimeout(() => {
            sincronizarHorarioDeBrasilia()
            setSincronizando(false)
        }, aleatorioEntre(SINCRONIZAR_MIN_MS, SINCRONIZAR_MAX_MS))
    }

    return (
        <>
            <SecaoResolucao />
            {CENA_APAGADA_DISPONIVEL && <SecaoBrilho />}

            <h3>Data e hora</h3>
            <div className='config-linha'>
                <b className='config-relogio'>
                    {dataAtual.toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    {' · '}
                    {dataAtual.toLocaleDateString(idioma, { day: '2-digit', month: 'long', year: 'numeric' })}
                </b>
                {/* "Alterar" sempre antes do "Sincronizar" */}
                <div ref={areaCalendarioRef} className='config-area-calendario'>
                    <button
                        type='button'
                        className={`config-botao ${calendario === 'aberto' ? 'ativo' : ''}`}
                        onClick={() => setCalendario(estado => (estado === 'aberto' ? 'fechando' : 'aberto'))}
                    >
                        Alterar
                    </button>
                    {/* o mesmo calendário da barra de tarefas (15% menor), flutuando no canto do Config */}
                    {calendario !== 'fechado' && (
                        <div className='config-calendario'>
                            <Calendario fechando={calendario === 'fechando'} aoTerminarDeFechar={() => setCalendario('fechado')} />
                        </div>
                    )}
                </div>
                <button type='button' className={`config-botao ${sincronizando ? 'sincronizando' : ''}`} onClick={sincronizar}>
                    <i className='config-botao-giro' aria-hidden='true'>⟳</i> Sincronizar
                </button>
            </div>

            <SecaoIdioma />

            <SecaoFormatar />
        </>
    )
}

// Config.exe: menu de ícones na esquerda (o nome aparece no hover) e a categoria escolhida na direita,
// sempre com um cabeçalho. Vindo do "Experimentar" da notificação de temas, abre direto em Personalização.
// Vindo da pesquisa do menu iniciar ou de uma notificação (destinoConfig), abre na categoria (e aba do Sobre) pedida
// e, se tiver secao (o título da seção, ex.: 'Formatar'), já rola até ela, como se a pessoa tivesse descido até lá.
const Config = ({ fecharApp, minimizarApp, classeAnimacao, radioLigado, musicaTocando, corNeon, volume, aoMudarVolume, aoDesligarRadio }) => {
    const { tema, destacarTemas, destacarIdioma, destacarWallpaper, destinoConfig, setDestinoConfig } = useSistemaTablet()
    const [idCategoria, setIdCategoria] = useState(() => destinoConfig?.categoria ?? (destacarIdioma ? 'sistema' : 'personalizacao'))
    // aba em que o Sobre abre (vem do destinoConfig); o pedido muda a cada destino, para o Sobre abrir de novo nela
    const [abaDoSobre, setAbaDoSobre] = useState(() => ({ aba: destinoConfig?.aba, pedido: 0 }))
    // seção até onde rolar depois de abrir a categoria (título do <h3>); null = fica no topo
    const [secaoPedida, setSecaoPedida] = useState(() => destinoConfig?.secao ?? null)
    const conteudoRef = useRef(null)
    const categoria = CATEGORIAS.find(item => item.id === idCategoria)

    // o destino vale uma vez: aplica (mesmo com o Config já aberto) e limpa
    useEffect(() => {
        if (!destinoConfig) return
        setIdCategoria(destinoConfig.categoria)
        setAbaDoSobre(atual => ({ aba: destinoConfig.aba, pedido: atual.pedido + 1 }))
        setSecaoPedida(destinoConfig.secao ?? null)
        if (conteudoRef.current) conteudoRef.current.scrollTop = 0
        setDestinoConfig(null)
    }, [destinoConfig, setDestinoConfig])

    // com a categoria já na tela: acha o título da seção e desce até ele (do mesmo jeito que o Idioma, vindo da
    // bandeja), deslizando
    useEffect(() => {
        if (!secaoPedida) return
        const quadro = requestAnimationFrame(() => {
            const conteudo = conteudoRef.current
            const titulo = [...(conteudo?.querySelectorAll('h3') ?? [])].find(h3 => h3.textContent.trim() === secaoPedida)
            if (titulo) conteudo.scrollTo({ top: titulo.offsetTop - 12, behavior: 'smooth' })
            setSecaoPedida(null)
        })
        return () => cancelAnimationFrame(quadro)
    }, [secaoPedida, idCategoria])

    useEffect(() => {
        if (destacarTemas || destacarWallpaper) setIdCategoria('personalizacao')
    }, [destacarTemas, destacarWallpaper])

    // vindo da bandeja (clique em "Idioma"): abre em Sistema, e a seção de idioma rola até ela mesma
    useEffect(() => {
        if (destacarIdioma) setIdCategoria('sistema')
    }, [destacarIdioma])

    const escolher = (id) => {
        setIdCategoria(id)
        // escolhendo pelo menu, o Sobre volta a abrir na primeira aba
        setAbaDoSobre(atual => ({ ...atual, aba: undefined }))
        if (conteudoRef.current) conteudoRef.current.scrollTop = 0
    }

    return (
        <div className={`janela-config ${classeAnimacao}`} data-luz={categoria.luz}>
            <WindowBar fecharApp={fecharApp} minimizarApp={minimizarApp} idDoAppPraFechar='app_config' escura={tema === TEMAS.noturno} />

            <div className='config-corpo'>
                <nav className='config-menu' aria-label='Categorias'>
                    {CATEGORIAS.map(({ id, nome, Icone }) => (
                        <button
                            key={id}
                            type='button'
                            className={id === idCategoria ? 'ativa' : ''}
                            aria-current={id === idCategoria ? 'page' : undefined}
                            onClick={() => escolher(id)}
                        >
                            <Icone />
                            <em>{nome}</em>
                        </button>
                    ))}
                </nav>

                {tema === TEMAS.pixel && <CenaMata className='config-cena' hora={categoria.horaNaMata} />}

                <div ref={conteudoRef} className='janela-configuracao-led'>
                    <div className='wrapper-configuracao' key={idCategoria}>
                        <Cabecalho categoria={categoria} />
                        {idCategoria === 'personalizacao' && <Personalizacao />}
                        {idCategoria === 'cena' && (
                            <Cena
                                radioLigado={radioLigado}
                                musicaTocando={musicaTocando}
                                corNeon={corNeon}
                                volume={volume}
                                aoMudarVolume={aoMudarVolume}
                                aoDesligarRadio={aoDesligarRadio}
                            />
                        )}
                        {idCategoria === 'sistema' && <Sistema />}
                        {idCategoria === 'sobre' && <SobreSistema key={abaDoSobre.pedido} abaInicial={abaDoSobre.aba} />}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Config
