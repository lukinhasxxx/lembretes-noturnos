import './TelaTexto.css'
import { appsVisiveis } from '../../apps.config'
import { DURACAO_BOOT_TEXTO_MS, DURACAO_ENCERRANDO_MS, DURACAO_LOGIN_TEXTO_MS, SISTEMA } from '../../tablet.config'
import { montarRaiz } from '../../componentes/Arquivos/sistemaDeArquivos'

// as pastas do C: e quantos apps tem, do mesmo lugar que o Arquivos e o Terminal leem (pasta ou app novo já sai aqui)
const nomesDasPastas = () => montarRaiz().filhos.map((pasta) => pasta.nome).join(', ')

// as linhas de cada etapa e o tempo que elas têm para aparecer (uma depois da outra)
const ETAPAS = {
    // entrando no TTY: a interface vai sendo desligada (o tablet reinicia só com texto)
    reiniciando: {
        duracao: DURACAO_ENCERRANDO_MS,
        linhas: () => [
            'Encerrando a interface gráfica...',
            '[ OK ] Janelas fechadas',
            '[ OK ] Barra de tarefas e menu iniciar desligados',
            'Reiniciando só com texto...',
        ],
    },
    boot: {
        duracao: DURACAO_BOOT_TEXTO_MS,
        linhas: () => [
            'TerminalOS 1.0 · Lembretes Noturnos',
            '[ OK ] Ligando o tablet',
            '[ OK ] Montando o disco C:',
            `[ OK ] Lendo as pastas: ${nomesDasPastas()}`,
            `[ OK ] ${appsVisiveis().length} apps prontos para abrir pelo nome`,
            '[ OK ] Rádio da varanda à espera',
            '[ OK ] Interface gráfica: desligada',
            'Iniciando o tty1...',
        ],
    },
    // no lugar das boas-vindas: o login de terminal
    login: {
        duracao: DURACAO_LOGIN_TEXTO_MS,
        linhas: () => [
            `tty1 login: ${SISTEMA.usuario}`,
            'Senha: ********',
            `Último acesso: ${new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} no tty1`,
        ],
    },
    desligando: {
        duracao: DURACAO_ENCERRANDO_MS,
        linhas: () => [
            'Encerrando o TerminalOS...',
            '[ OK ] Pastas e rádio guardados',
            'Desligando...',
        ],
    },
}

// Telas do sistema no TTY (o tema sem interface): o boot, o login e o encerrar são só texto, linha por linha, como
// num computador sem interface gráfica. "[ OK ]" sai em verde. Com movimento reduzido, tudo aparece de uma vez.
// etapa: 'boot' | 'login' | 'reiniciando' | 'desligando'
const TelaTexto = ({ etapa }) => {
    const { duracao, linhas } = ETAPAS[etapa]
    const texto = linhas()
    // as linhas aparecem ao longo de ~70% do tempo (a última ainda fica um pouco na tela)
    const passo = (duracao * 0.7) / texto.length

    return (
        <div className='tela-texto' style={{ '--passo-linha': `${passo}ms` }} role='status'>
            {texto.map((linha, indice) => (
                <p key={linha} style={{ '--indice-linha': indice }}>
                    {linha.startsWith('[ OK ]') ? <><b>[ OK ]</b>{linha.slice(6)}</> : linha}
                </p>
            ))}
            <span className='tela-texto-cursor' style={{ '--indice-linha': texto.length }} aria-hidden='true' />
        </div>
    )
}

export default TelaTexto
