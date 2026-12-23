import './GerenciadorTarefas.css'
import { useEffect, useRef, useState } from 'react'
import WindowBar from '../../sistema/WindowBar/WindowBar'
import { APPS, appDaTela } from '../../apps.config'
import { NOME_SISTEMA_POR_TEMA } from '../../tablet.config'
import { TEMAS } from '../../hooks/useTemaSistema'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { useJanelaFlutuante } from '../../hooks/useJanelaFlutuante'
import { useUsoReal } from '../../hooks/useUsoReal'
import Desempenho, { PONTOS_DO_GRAFICO } from './Desempenho'

// quanto cada app "pesa" em relação aos outros (o DOOM pesa mais que o Sudoku). Os TOTAIS são medidos de verdade
// (useUsoReal); estes pesos só repartem o total entre os processos, porque o navegador não mede app por app
const PESO_DOS_APPS = {
    app_loja: { cpu: 1, memoria: 14 },
    app_navegador: { cpu: 3, memoria: 48 },
    app_doom: { cpu: 14, memoria: 182 },
    app_xadrez: { cpu: 4, memoria: 64 },
    app_sudoku: { cpu: 1, memoria: 23 },
    app_config: { cpu: 2, memoria: 41 },
    app_lembretes: { cpu: 1, memoria: 19 },
    app_gerenciador: { cpu: 3, memoria: 16 },
    app_arquivos: { cpu: 1, memoria: 28 },
    app_terminal: { cpu: 1, memoria: 12 },
    app_varanda: { cpu: 1, memoria: 18 },
    app_pacotes_de_tema: { cpu: 1, memoria: 9 },
}
// a cada quanto os números mudam (como o "Velocidade de atualização: Normal" do Windows)
const ATUALIZAR_A_CADA_MS = 1200
// finalizar: a linha sai com a animação do tema (CSS .finalizando, mesmo tempo) e só então o processo fecha
const TEMPO_DE_SAIR = 300

// sobe e desce um pouco em volta do peso: a janela da frente trabalha mais, a de trás quase para
const oscilar = (base, naFrente) => {
    const ritmo = naFrente ? 1 : 0.35
    return Math.max(0, base * ritmo * (0.7 + Math.random() * 0.6))
}

const formatarMemoria = (mb) => (mb >= 1000 ? `${(mb / 1024).toFixed(1).replace('.', ',')} GB` : `${Math.round(mb)} MB`)
const formatarCpu = (cpu) => `${cpu < 10 ? cpu.toFixed(1).replace('.', ',') : Math.round(cpu)}%`

// Gerenciador de Tarefas: os apps abertos de verdade (finalizar fecha mesmo) e uns processos do sistema. O total de
// CPU e de memória é medido de verdade na página (useUsoReal) e repartido entre os processos pelos pesos. Finalizar um processo do sistema tem consequência:
// o rádio desliga o rádio da cena e o sistema pergunta antes de desligar o tablet.
// aoDesligarRadio / radioLigado: o rádio da varanda (vem do App, como no Config)
const GerenciadorTarefas = ({ fecharApp, minimizarApp, classeAnimacao, radioLigado, aoDesligarRadio }) => {
    const { appsAbertos, telaAtiva, finalizarApp, abrirApp, ultimaTela, tema, desligarSistema } = useSistemaTablet()
    // a cada atualização muda o sorteio (os números novos vêm no próximo desenho)
    const [, setRodada] = useState(0)
    const [selecionado, setSelecionado] = useState(null)
    // pedindo confirmação para finalizar o sistema (desliga o tablet)
    const [confirmarSistema, setConfirmarSistema] = useState(false)
    // o processo saindo: a linha some com a animação do tema e só depois ele fecha de verdade
    const [finalizando, setFinalizando] = useState(null)
    const esperaRef = useRef(null)
    useEffect(() => () => clearTimeout(esperaRef.current), [])
    const naFrente = telaAtiva === 'gerenciador.exe'
    // janela flutuante: no meio da tela, arrastável pela barra
    const { janelaRef, estilo, eventosDaAlca } = useJanelaFlutuante()
    // números de verdade da página (só mede com a janela na frente)
    const uso = useUsoReal(naFrente, ATUALIZAR_A_CADA_MS)
    const [aba, setAba] = useState('processos')
    // o último minuto medido, para a aba Desempenho (guarda mesmo com a aba Processos aberta)
    const [historico, setHistorico] = useState({ cpu: [], memoria: [], fps: [] })
    useEffect(() => {
        if (!uso) return
        const somar = (lista, valor) => [...lista, valor ?? 0].slice(-PONTOS_DO_GRAFICO)
        setHistorico((atual) => ({ cpu: somar(atual.cpu, uso.cpu), memoria: somar(atual.memoria, uso.memoria), fps: somar(atual.fps, uso.fps) }))
    }, [uso])

    // só atualiza com a janela na frente (escondida, não gasta nada)
    useEffect(() => {
        if (!naFrente) return
        const intervalo = setInterval(() => setRodada((rodada) => rodada + 1), ATUALIZAR_A_CADA_MS)
        return () => clearInterval(intervalo)
    }, [naFrente])

    const appDaFrente = appDaTela(telaAtiva)
    const nomeDoSistema = NOME_SISTEMA_POR_TEMA[tema] ?? NOME_SISTEMA_POR_TEMA.padrao

    // apps (em cima, na ordem em que foram abertos) e os processos do sistema (embaixo)
    const processosPorPeso = [
        ...appsAbertos.map((id) => {
            const peso = PESO_DOS_APPS[id] ?? { cpu: 1, memoria: 20 }
            const daFrente = id === appDaFrente
            return {
                id,
                nome: APPS[id].nome,
                icone: APPS[id].icone,
                tipo: 'app',
                status: daFrente ? 'Em primeiro plano' : 'Em segundo plano',
                cpu: oscilar(peso.cpu, daFrente),
                memoria: peso.memoria * (0.97 + Math.random() * 0.06),
            }
        }),
        {
            id: 'sistema',
            nome: `Sistema (${nomeDoSistema})`,
            tipo: 'sistema',
            status: 'Essencial',
            // o PixelOS é leve (8 bits), o NightOS tem as estrelinhas
            cpu: oscilar(tema === TEMAS.pixel ? 0.8 : 1.6, true),
            memoria: tema === TEMAS.pixel ? 64 : 112,
        },
        {
            id: 'area-de-trabalho',
            nome: 'Área de trabalho',
            tipo: 'sistema',
            status: 'Essencial',
            cpu: oscilar(0.4, telaAtiva === 'desktop'),
            memoria: 38,
        },
        ...(radioLigado ? [{
            id: 'radio',
            nome: 'Rádio da varanda',
            tipo: 'radio',
            status: 'Tocando',
            cpu: oscilar(2.2, true),
            memoria: 12,
        }] : []),
    ]

    // os pesos repartem o total medido: cada um fica com a sua parte, e a soma bate com o que a página usa de verdade
    const somaDosPesosCpu = processosPorPeso.reduce((soma, processo) => soma + processo.cpu, 0)
    const somaDosPesosMemoria = processosPorPeso.reduce((soma, processo) => soma + processo.memoria, 0)
    const fatorCpu = uso && somaDosPesosCpu > 0 ? uso.cpu / somaDosPesosCpu : 1
    const fatorMemoria = uso?.memoria && somaDosPesosMemoria > 0 ? uso.memoria / somaDosPesosMemoria : 1
    const processos = processosPorPeso.map((processo) => ({ ...processo, cpu: processo.cpu * fatorCpu, memoria: processo.memoria * fatorMemoria }))

    const totalCpu = Math.min(100, processos.reduce((soma, processo) => soma + processo.cpu, 0))
    const totalMemoria = processos.reduce((soma, processo) => soma + processo.memoria, 0)
    const escolhido = processos.find((processo) => processo.id === selecionado)

    // o que o "Finalizar tarefa" faz com cada tipo: app fecha na hora, rádio desliga, a área de trabalho não dá
    // (o Windows reinicia o Explorer; aqui ela só "pisca"), o sistema pergunta antes (desliga o tablet)
    const finalizar = () => {
        if (!escolhido || finalizando) return
        if (escolhido.tipo === 'app' || escolhido.tipo === 'radio') {
            const alvo = escolhido
            setFinalizando(alvo.id)
            esperaRef.current = setTimeout(() => {
                if (alvo.tipo === 'radio') aoDesligarRadio()
                else if (alvo.id === 'app_gerenciador') fecharApp('app_gerenciador')
                else finalizarApp(alvo.id)
                setFinalizando(null)
                setSelecionado(null)
            }, TEMPO_DE_SAIR)
        } else if (escolhido.id === 'sistema') {
            setConfirmarSistema(true)
        }
    }

    // duplo clique num app: vai para ele (como o "Alternar para" do Windows)
    const irPara = (processo) => {
        if (processo.tipo !== 'app' || processo.id === 'app_gerenciador') return
        abrirApp(processo.id, ultimaTela[processo.id])
    }

    const podeFinalizar = escolhido && escolhido.id !== 'area-de-trabalho'

    return (
        <div
            ref={janelaRef}
            className={`janela-gerenciador janela-flutuante ${classeAnimacao}`}
            style={estilo}
        >
            <div className='gerenciador-alca' {...eventosDaAlca}>
                <WindowBar fecharApp={fecharApp} minimizarApp={minimizarApp} idDoAppPraFechar='app_gerenciador' escura={tema === TEMAS.noturno}>
                    <div className='gerenciador-titulo-janela'>
                        <img src={process.env.PUBLIC_URL + APPS.app_gerenciador.icone} alt='' />
                        <p>Gerenciador de Tarefas</p>
                    </div>
                </WindowBar>
            </div>

            <div className='gerenciador-corpo'>
                <div className='gerenciador-abas' role='tablist'>
                    {[['processos', 'Processos'], ['desempenho', 'Desempenho']].map(([id, nome]) => (
                        <button key={id} type='button' role='tab' aria-selected={aba === id} className={aba === id ? 'ativa' : ''} onClick={() => setAba(id)}>
                            {nome}
                        </button>
                    ))}
                    {uso && (
                        <span className='gerenciador-medido' title='Medido agora no seu aparelho'>
                            {uso.fps} FPS{uso.nucleos ? ` · ${uso.nucleos} núcleos` : ''}
                        </span>
                    )}
                </div>

                {aba === 'desempenho' && <Desempenho historico={historico} uso={uso} tema={tema} />}

                {aba === 'processos' && (<>
                <div className='gerenciador-tabela' role='grid' aria-label='Processos'>
                    <div className='gerenciador-linha gerenciador-cabecalho' role='row'>
                        <span role='columnheader'>Nome</span>
                        <span role='columnheader'>Status</span>
                        <span role='columnheader' className='numero'>
                            <b>{formatarCpu(totalCpu)}</b>
                            CPU
                        </span>
                        <span role='columnheader' className='numero'>
                            <b>{formatarMemoria(totalMemoria)}</b>
                            Memória
                        </span>
                    </div>

                    <div className='gerenciador-lista'>
                        {processos.map((processo, indice) => {
                            const primeiroDoSistema = processo.tipo !== 'app' && processos[indice - 1]?.tipo === 'app'
                            return (
                                <div key={processo.id} role='presentation'>
                                    {(indice === 0 && processo.tipo === 'app') && <p className='gerenciador-grupo'>Apps ({appsAbertos.length})</p>}
                                    {(primeiroDoSistema || (indice === 0 && processo.tipo !== 'app')) && <p className='gerenciador-grupo'>Processos do sistema</p>}
                                    <button
                                        type='button'
                                        role='row'
                                        aria-selected={selecionado === processo.id}
                                        className={`gerenciador-linha${selecionado === processo.id ? ' selecionada' : ''}${finalizando === processo.id ? ' finalizando' : ''}`}
                                        onClick={() => setSelecionado(processo.id)}
                                        onDoubleClick={() => irPara(processo)}
                                    >
                                        <span className='gerenciador-nome' role='gridcell'>
                                            {processo.icone
                                                ? <img src={process.env.PUBLIC_URL + processo.icone} alt='' />
                                                : <i className={`gerenciador-icone-sistema ${processo.tipo}`} data-processo={processo.id} aria-hidden='true' />}
                                            {processo.nome}
                                        </span>
                                        <span role='gridcell' className='gerenciador-status'>{processo.status}</span>
                                        <span role='gridcell' className='numero' style={{ '--uso': Math.min(1, processo.cpu / 20) }}>{formatarCpu(processo.cpu)}</span>
                                        <span role='gridcell' className='numero' style={{ '--uso': Math.min(1, processo.memoria / 300) }}>{formatarMemoria(processo.memoria)}</span>
                                    </button>
                                </div>
                            )
                        })}
                    </div>
                </div>

                <div className='gerenciador-rodape'>
                    <span className='gerenciador-dica'>
                        {escolhido?.id === 'area-de-trabalho' ? 'A área de trabalho não pode ser finalizada.' : 'Duplo clique num app vai para ele.'}
                    </span>
                    <button type='button' className='config-botao' disabled={!podeFinalizar || Boolean(finalizando)} onClick={finalizar}>
                        Finalizar tarefa
                    </button>
                </div>
                </>)}

                {confirmarSistema && (
                    <div className='gerenciador-aviso-fundo'>
                        <div className='gerenciador-aviso' role='alertdialog' aria-labelledby='gerenciador-aviso-titulo'>
                            <strong id='gerenciador-aviso-titulo'>Finalizar o {nomeDoSistema}?</strong>
                            <p>Sem ele o tablet não funciona: ele vai desligar.</p>
                            <div className='gerenciador-aviso-botoes'>
                                <button type='button' className='config-botao config-botao-perigo' onClick={desligarSistema}>Desligar</button>
                                <button type='button' className='config-botao' onClick={() => setConfirmarSistema(false)}>Cancelar</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default GerenciadorTarefas
