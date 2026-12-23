import { useCallback, useEffect, useRef } from 'react';
import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { ModalTablet, TabletMesa, acabouDeFormatar, useSistemaTablet } from './features/tablet';
import { MuralDeNotas, VisibilidadePainelProvider } from './features/mural';
import { PlayerRadio, MiniPlayer, PLAYLIST, useMusicasDaPessoa } from './features/radio';
import { Palco, Ancora } from './features/cena';
import { JanelaArrastavel, MINI_PLAYER, MODAL_TABLET } from './features/hud';
import { ModoCelular, GuardarTablet } from './features/celular';
import { useEstadoPersistido } from './shared/hooks/useEstadoPersistido';
import { useDispositivo } from './shared/hooks/useDispositivo';
import { vibrar } from './shared/utils/vibrar';
import { lazy, Suspense } from 'react';
import { LuzesDaCasaProvider, CENA_APAGADA_DISPONIVEL } from './features/cena/LuzesDaCasa/LuzesDaCasa';

// Luz da cena (experimental): só aparece com ?luz no endereço; sem ele o código nem é baixado
const LuzDaCena = lazy(() => import('./features/cena/LuzDaCena/LuzDaCena'));
const comLuzDaCena = new URLSearchParams(window.location.search).has('luz');
// Cena apagada (teste): só com ?apagado no endereço
const CenaApagada = lazy(() => import('./features/cena/CenaApagada/CenaApagada'));

// momento em que a borda neon definitiva do mural acende (neonGlow começa com 6s de atraso em .painel-surgindo,
// no MuralDeNotas.css). As notas só aparecem aqui, no fim da animação de ligar.
const MOMENTO_BORDA_FINAL_MURAL_MS = 6000

// duração do glitch das notas sumindo ao limpar o mural (igual à animação notas-apagando no MuralDeNotas.css)
const DURACAO_APAGANDO_NOTAS_MS = 450

// depois do "Formatar" a página recarrega: a cena aparece e, passado este tempo, o tablet abre sozinho
const ABRIR_TABLET_DEPOIS_DE_FORMATAR_MS = 700


function App() {

const [lembretes, setLembretes] = useEstadoPersistido('lembretes', [])
const [painelLigadoPermanente,setPainelLigadoPermanente] = useState(false)
const [animacaoJaAtivada,setAnimacaoJaAtivada] = useState(false)
const [primeiraMensagemPainel,setPrimeiraMensagemPainel] = useState(false)
const [radioLigado, setRadioLigado] = useState(false)
const [foiDesligadoComBotao, setfoiDesligadoComBotao] = useState(true)
const [foiPausadoManualmente, setFoiPausadoManualmente] = useState(false);
const [luzRadio, setLuzRadio] = useEstadoPersistido('luz-radio', '#00CCFF')
const [volume, setVolume] = useEstadoPersistido('volume', 1)
const [ligarTabletPrimeiraVez, setLigarTabletPrimeiraVez] = useState(false)
// enquanto o mural faz a animação de ligar, as notas (inclusive as salvas) ficam escondidas;
// todas aparecem juntas na piscada final, no mesmo momento em que a nota nova entra
const [notasVisiveisNoMural, setNotasVisiveisNoMural] = useState(true)
// glitch das notas sumindo no mural enquanto o "limpar tudo" acontece
const [apagandoNotas, setApagandoNotas] = useState(false)
// o mural ligado já mostrou algum lembrete nesta sessão: mesmo se todos forem apagados, o botão
// mostrar/esconder painel continua no tablet
const [muralJaTeveLembretes, setMuralJaTeveLembretes] = useState(false)
useEffect(() => {
  if (painelLigadoPermanente && lembretes.length > 0) setMuralJaTeveLembretes(true)
}, [painelLigadoPermanente, lembretes.length])






const audioRef = useRef(null);
// as faixas ficam em features/radio/playlist.js (a pasta Músicas do tablet lê a mesma lista)
const playlist = PLAYLIST

// as do projeto e, depois delas, as que a pessoa pôs na pasta Músicas do tablet (salvas no navegador)
const musicasDaPessoa = useMusicasDaPessoa()
const musicas = [...playlist, ...musicasDaPessoa.musicas];
const [indiceMusicaAtual, setIndiceMusicaAtual] = useState(0);
const [estaTocando, setEstaTocando] = useState(false);
// a faixa ainda chegando (ela só baixa no play): o mini player mostra "Carregando…" até tocar de verdade
const [carregandoMusica, setCarregandoMusica] = useState(false);

const tocarOuPausar = () => {
  if(estaTocando){
    audioRef.current.pause();
    setFoiPausadoManualmente(true)
  } else {
    audioRef.current.play();
    setFoiPausadoManualmente(false)
  }
  setEstaTocando(!estaTocando)
}

const proximaMusica= () => {
  // eh praticamente um(0 + 1) % 2 = 1. (1 + 1) % 2 = 0.
  setTimeout( ()=> {
    setIndiceMusicaAtual( (indiceAnterior)=> (indiceAnterior + 1) % musicas.length)
  },150 )
  
}

const musicaAnterior = () => {
    setTimeout( ()=> {
    setIndiceMusicaAtual ( (indiceAnterior)=> (indiceAnterior -1 +musicas.length) % musicas.length)
  },150  )

}

useEffect( () => {
  if (estaTocando){
    audioRef.current.play();
  }
},[indiceMusicaAtual, estaTocando]  )


const gerenciarEstadoRadio = () => {

  if (!radioLigado) {
    vibrar()
    if (!foiPausadoManualmente || !foiDesligadoComBotao) {
      audioRef.current.play();
      setEstaTocando(true);
      setFoiPausadoManualmente(false);
      setfoiDesligadoComBotao(true);
    } else {
      audioRef.current.pause();
      setEstaTocando(false);
    }
  }
  setRadioLigado(ligado => !ligado);
}

const gerenciarDesligamentoRadio = () => {

audioRef.current.pause();
  setEstaTocando(false);
  setRadioLigado(false);
  setfoiDesligadoComBotao(false);
}

// tirando uma música da pessoa da pasta Músicas: se era a que estava no rádio, ele para e volta para a 1ª faixa;
// se vinha antes dela na lista, a atual anda uma casa para trás (o índice muda, a música não)
const removerMusicaDaPessoa = (id) => {
  const indice = musicas.findIndex((musica) => musica.id === id)
  if (indice === indiceMusicaAtual) {
    audioRef.current.pause()
    setEstaTocando(false)
    setIndiceMusicaAtual(0)
  } else if (indice >= 0 && indice < indiceMusicaAtual) {
    setIndiceMusicaAtual((atual) => atual - 1)
  }
  musicasDaPessoa.remover(id)
}

// arquivo de música aberto no tablet (pasta Músicas do app Arquivos): liga o rádio já tocando aquela faixa
const tocarFaixa = (indice) => {
  setIndiceMusicaAtual(indice)
  setRadioLigado(true)
  setEstaTocando(true)
  setFoiPausadoManualmente(false)
  setfoiDesligadoComBotao(true)
}

// Liga o mural pela primeira vez (com a animação de inicialização) e fecha o tablet para a pessoa ver.
// Usado ao mandar o primeiro lembrete e pelo botão "Mostrar painel" quando já existem lembretes salvos.
const ligarMuralComAnimacao = () => {
    focarNoPainel()
    setPainelLigadoPermanente(true)
    setAnimacaoJaAtivada(true);
    setModalAberto(false);
    setLigarTablet(false);
    setNotasVisiveisNoMural(false);

    // revela as notas e libera a mensagem de "sem lembretes" juntas, para ela não piscar antes
    setTimeout(()=> {
        setNotasVisiveisNoMural(true);
        setPrimeiraMensagemPainel(true);
        } ,MOMENTO_BORDA_FINAL_MURAL_MS)
}

const adicionarLembrete = (textoDaNota) => {

  const novoLembrete = {
    id: uuidv4(),
    texto: textoDaNota,
    fixar: false
  };

setTimeout(()=> {

if(!painelLigadoPermanente){
    ligarMuralComAnimacao()

    setTimeout(()=> {
        setLembretes(lembretesAnteriores => [...lembretesAnteriores, novoLembrete])
        } ,5000)
      } else {
          focarNoPainel()
          setLembretes( lembretesAnteriores => [...lembretesAnteriores, novoLembrete]);
          if(!primeiraMensagemPainel){
            setPrimeiraMensagemPainel(true)
          }
  }

},200)
};


useEffect( ()=>{
if(audioRef.current){
  audioRef.current.volume=volume
}},[volume] )


// RASCUNHO: site de música aberto no navegador do tablet (Lofi Café, Poolside...). O rádio da varanda "sintoniza"
// nele: a música daqui pausa e o rádio da cena acende com a cor e o nome da estação. null = nenhum site tocando
const [estacaoDoSite, setEstacaoDoSite] = useState(null)
const sintonizarSite = useCallback((estacao) => {
  if (estacao) {
    audioRef.current?.pause()
    setEstaTocando(false)
  }
  setEstacaoDoSite(estacao)
}, [])
// o que a cena mostra: o rádio de verdade ligado ou um site tocando
const radioAceso = radioLigado || !!estacaoDoSite
const corDoRadio = estacaoDoSite ? estacaoDoSite.cor : luzRadio

// painel do rádio aceso enquanto a música toca
const painelRadio = () => estaTocando || !!estacaoDoSite



function fixarLembrete(id) {
  vibrar()
  setLembretes(lembretes.map(lembrete => {
    if (lembrete.id === id) {
      return { ...lembrete, fixar: !lembrete.fixar
      };
    } else{
      return lembrete
    }
  }).sort((a,b)=> b.fixar-a.fixar)
);

}
   function deletarLembrete(id) {
      vibrar()
      setTimeout(()=>{
        setLembretes(lembretes.filter(lembrete => lembrete.id !== id))}
        ,200)
    }

// "Limpar" (aba holográfica na lateral do mural): se o mural está mostrando notas, elas dão um glitch e somem antes de apagar
const limparTodosLembretes = () => {
  if (!painelLigadoPermanente || !notasVisiveisNoMural) {
    setLembretes([])
    return
  }

  setApagandoNotas(true)
  setTimeout(() => {
    setLembretes([])
    setApagandoNotas(false)
  }, DURACAO_APAGANDO_NOTAS_MS)
}
    

const [ligarTablet,setLigarTablet] = useState(false)
const [modalAberto,setModalAberto] = useState(false)
// sistema do tablet (vem do SistemaTabletProvider, no index.js): desligado até o primeiro clique;
// aí roda boot → boas-vindas → área de trabalho. O resto (bloquear, desligar...) o modal pega direto do contexto.
const { sistemaDesligado, ligarSistema, tema, resolucaoTablet } = useSistemaTablet()
// celular (toque, sem mouse) e se está em pé: o celular ganha tamanhos e posições próprios
const { celular, emPe } = useDispositivo()
// celular em pé: pedido para a cena deslizar até uma parada (ex.: o painel ao mandar um lembrete)
const [focoCena, setFocoCena] = useState(null)
const focarNoPainel = () => setFocoCena({ parada: 'mural', vez: Date.now() })

// "Desligar" no menu iniciar terminou: fecha o modal e apaga a tela do tablet da mesa.
// O próximo clique no tablet da mesa liga de novo (boot completo).
useEffect(() => {
  if (!sistemaDesligado) return

  setModalAberto(false)
  setLigarTablet(false)
}, [sistemaDesligado])

const gerenciarTablet = () => {

ligarSistema() // só faz algo se o tablet estiver desligado
setModalAberto(ligado=> !ligado);
setLigarTablet(ligado =>!ligado);
setLigarTabletPrimeiraVez(true)
}

// a página recarregou por causa do "Formatar" (Config → Sistema): depois de um instante (a cena aparece
// primeiro) o tablet abre sozinho e dá o boot, como no primeiro acesso
useEffect(() => {
  if (!acabouDeFormatar()) return
  const timer = setTimeout(gerenciarTablet, ABRIR_TABLET_DEPOIS_DE_FORMATAR_MS)
  return () => clearTimeout(timer)
  // só na abertura da página
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [])

  return (
    // luzes da casa: a cena apagada (no palco) e o app Varanda (no tablet) mexem no mesmo estado
    <LuzesDaCasaProvider>
    <VisibilidadePainelProvider>
    
    {/* data-celular / data-orientacao: o CSS ajusta tamanhos só no celular (ver Ancora.css) */}
    <div className="App" data-celular={celular || undefined} data-orientacao={emPe ? 'em-pe' : 'deitado'}>

    <Palco
      // celular: versão menor do vídeo (o Full HD nem chega a ser baixado)
      videoSrc={process.env.PUBLIC_URL + (celular ? '/videos/video-background-hd-mobile.mp4' : '/videos/video-background.mp4')}
      posterSrc={process.env.PUBLIC_URL + '/imagens/poster-cena.jpg'}
      // celular em pé: a cena fica mais larga que a tela e dá para arrastar para os lados
      arrastavel={celular && emPe}
      foco={focoCena}
    >
      {comLuzDaCena && <Suspense fallback={null}><LuzDaCena radioLigado={radioAceso} corRadio={corDoRadio} /></Suspense>}
      {CENA_APAGADA_DISPONIVEL && <Suspense fallback={null}><CenaApagada radioLigado={radioAceso} corRadio={corDoRadio} /></Suspense>}
      <Ancora ponto='radio'>
        <PlayerRadio
          corLuzRadio = {corDoRadio}
          radioLigado={radioAceso}
          setRadioLigado={setRadioLigado}
          aoClicarNoRadio = {gerenciarEstadoRadio}
          painelRadio = {painelRadio}
          />
      </Ancora>

      <Ancora ponto='tablet'>
        <TabletMesa ligado={ligarTablet} aoClicar={gerenciarTablet} />
      </Ancora>

      <Ancora ponto='mural'>
        <MuralDeNotas
          lembretes={notasVisiveisNoMural ? lembretes : []}
          aoDeletar={deletarLembrete}
          apagandoNotas={apagandoNotas}
          aoLimparTudo={limparTodosLembretes}
          aoFixar={fixarLembrete}
          painelLigadoPermanente={painelLigadoPermanente}
          animacaoDeveRodar={animacaoJaAtivada}
          conteudoVisivelPainel={primeiraMensagemPainel}
          tema={tema}
        />
      </Ancora>
    </Palco>
    {/* celular: card oferecendo tela cheia deitado, e o X para voltar */}
    {celular && <ModoCelular />}

    <audio
    ref={audioRef}
    // não baixa nada de áudio ao abrir o site; a faixa só carrega quando o rádio der play
    preload='none'
    // as da pessoa já vêm com o endereço pronto (blob:, do próprio navegador)
    src= {musicas[indiceMusicaAtual].daPessoa ? musicas[indiceMusicaAtual].src : process.env.PUBLIC_URL +musicas[indiceMusicaAtual].src}
    onEnded={proximaMusica}
    onPlay={(evento) => setCarregandoMusica(evento.currentTarget.readyState < 3)}
    onWaiting={() => setCarregandoMusica(true)}
    onPlaying={() => setCarregandoMusica(false)}
    onPause={() => setCarregandoMusica(false)}
    onError={() => setCarregandoMusica(false)}
    />



{/* RASCUNHO: a etiqueta da estação do site, no lugar do mini player, enquanto o rádio daqui está desligado */}
{estacaoDoSite && !radioLigado &&
   <div className='radio-estacao-do-site' style={{ '--cor-estacao': estacaoDoSite.cor }}>
     <span className='radio-estacao-do-site-ponto' />
     <span>sintonizado no tablet</span>
     <strong>{estacaoDoSite.nome}</strong>
   </div>
}

{radioLigado === true &&
   <JanelaArrastavel
   largura={MINI_PLAYER.largura}
   altura={MINI_PLAYER.altura}
   // celular: embaixo e centralizado, no alcance do dedo; PC: no lugar de sempre
   posicaoInicial={({ larguraTela, alturaTela, larguraJanela, alturaJanela }) => (celular
     ? { x: (larguraTela - larguraJanela) / 2, y: alturaTela - alturaJanela - 16 }
     : { x: larguraTela * 0.09, y: alturaTela * 0.57 })}
   cancel="button, input, textarea, select, option, a, img"
   zIndex={1}
   >
      <div className='draggable-wrapper'>
          <MiniPlayer
          radioLigado={radioLigado}
          musicaAtual={musicas[indiceMusicaAtual]}
          estaTocando= {estaTocando}
          carregando={carregandoMusica}
          tocarOuPausar={tocarOuPausar}
          proximaMusica={proximaMusica}
          musicaAnterior={musicaAnterior}
          aoDesligarRadio = {gerenciarDesligamentoRadio}
          volumeAtual={volume}
          aoMudarVolume={setVolume}
          />
      </div>
    </JanelaArrastavel>
}


 {ligarTabletPrimeiraVez &&
<JanelaArrastavel
  largura={MODAL_TABLET.largura}
  altura={MODAL_TABLET.altura}
  // celular: centralizado (ele ocupa quase a tela toda); PC: no lugar de sempre
  posicaoInicial={({ larguraTela, alturaTela, larguraJanela, alturaJanela }) => (celular
    ? { x: (larguraTela - larguraJanela) / 2, y: (alturaTela - alturaJanela) / 2 }
    : { x: larguraTela * 0.2, y: alturaTela * 0.09 })}
  visivel={modalAberto}
  // resolução escolhida no Config (15% menor ... 54% maior), sem passar do que cabe na tela
  fatorEscala={resolucaoTablet.fator}
  // celular: com o teclado aberto o tablet encolhe e sobe, para a caixa de texto não ficar atrás dele
  // (só deitado: em pé encolher deixava o tablet pequeno demais)
  subirComTeclado={!emPe}
  handle=".handle"
  cancel="button, input, textarea, select, option, a, .no-drag"
>
    <ModalTablet
      aoSubmeter={adicionarLembrete}
      validarLigadoDesligado={ligarTablet}
      painelLigadoPermanente={painelLigadoPermanente}
      haLembretesSalvos={lembretes.length > 0}
      muralJaTeveLembretes={muralJaTeveLembretes}
      aoLigarMural={ligarMuralComAnimacao}
      aoMostrarPainel={focarNoPainel}
      corNeon={setLuzRadio}
      radioLigado={radioLigado}
      volume={volume}
      aoMudarVolume={setVolume}
      musicaTocando={estaTocando}
      aoDesligarRadio={gerenciarDesligamentoRadio}
      indiceMusicaAtual={indiceMusicaAtual}
      aoTocarFaixa={tocarFaixa}
      musicas={musicas}
      aoAdicionarMusicas={musicasDaPessoa.adicionar}
      aoRemoverMusica={removerMusicaDaPessoa}
      // o comando radio do terminal (tocar/pausar, próxima, anterior): os mesmos botões do mini player
      aoTocarOuPausar={tocarOuPausar}
      aoProximaMusica={proximaMusica}
      aoMusicaAnterior={musicaAnterior}
      aoSintonizarSite={sintonizarSite}
    />
</JanelaArrastavel>
 }

 {/* celular: o tablet cobre quase a tela (e o tablet da mesa, que fecha ele): botão fixo para guardar */}
 {celular && <GuardarTablet aberto={modalAberto} aoGuardar={gerenciarTablet} />}








      
     
    </div>
  </VisibilidadePainelProvider>
    </LuzesDaCasaProvider>
  );
}

export default App;
