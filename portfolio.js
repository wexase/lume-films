// ============================================================
//  PORTFÓLIO DA LUME FILMS  ·  é aqui que você atualiza o site
// ============================================================
//  Cada linha entre { } é UMA foto ou UM vídeo da galeria.
//  A ordem das linhas é a ordem em que aparecem no site.
//
//  tipo      'foto' ou 'video'
//  cat       categoria do filtro: 'ensaios' ou 'eventos' (ou uma nova,
//            ex.: 'casamentos', e o botão do filtro aparece sozinho).
//            Vídeo não precisa de cat: aparece em "Todos" e em "Vídeo".
//  etiqueta  a palavrinha vermelha pequena (ex.: 'CASAL', 'EVENTO')
//  titulo    o nome que aparece embaixo (ex.: 'Aniversário da Olívia')
//  arquivo   caminho do arquivo, dentro da pasta fotos/ ou videos/
//  capa      (só vídeo) imagem de capa, dentro da pasta videos/
//
//  Para TROCAR o nome: mude o texto de titulo.
//  Para TIRAR: apague a linha inteira.
//  Para ADICIONAR: suba o arquivo na pasta e copie uma linha daqui.
//  Cuidado: mantenha as aspas e a vírgula no fim de cada linha.
// ============================================================

// quantos itens aparecem antes do botão "Ver mais trabalhos"
window.PORTFOLIO_INICIAL = 12;

window.PORTFOLIO = [
  { tipo: 'video', etiqueta: "VÍDEO", titulo: "Aniversario Olívia", arquivo: "videos/video-1.mp4", capa: "videos/video-1-capa.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "CASAL", titulo: "Chá Revelação", arquivo: "fotos/foto-01.jpg" },
  { tipo: 'foto', cat: "eventos", etiqueta: "EVENTO", titulo: "Aniversario Olivia", arquivo: "fotos/foto-02.jpg" },
  { tipo: 'video', etiqueta: "VÍDEO", titulo: "Vídeo Paloma Beauty", arquivo: "videos/video-2.mp4", capa: "videos/video-2-capa.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "CASAL", titulo: "Chá Revelação", arquivo: "fotos/foto-03.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "GESTANTE", titulo: "Chá Revelação", arquivo: "fotos/foto-04.jpg" },
  { tipo: 'foto', cat: "eventos", etiqueta: "CHÁ REVELAÇÃO", titulo: "Chá Revelação", arquivo: "fotos/foto-05.jpg" },
  { tipo: 'video', etiqueta: "VÍDEO", titulo: "Cavalgada dos Amigos", arquivo: "videos/video-3.mp4", capa: "videos/video-3-capa.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "ENSAIO", titulo: "Ensaio Corporativo", arquivo: "fotos/foto-06.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "CASAL", titulo: "Chá Revelação", arquivo: "fotos/foto-07.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "GESTANTE", titulo: "Chá Revelação", arquivo: "fotos/foto-08.jpg" },
  { tipo: 'foto', cat: "eventos", etiqueta: "EVENTO", titulo: "Aniversário", arquivo: "fotos/foto-09.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "GESTANTE", titulo: "Chá Revelação", arquivo: "fotos/foto-10.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "ENSAIO", titulo: "Ensaio Corporativo", arquivo: "fotos/foto-11.jpg" },
  { tipo: 'foto', cat: "eventos", etiqueta: "EVENTO", titulo: "Aniversario Olivia", arquivo: "fotos/foto-12.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "GESTANTE", titulo: "Chá Revelação", arquivo: "fotos/foto-13.jpg" },
  { tipo: 'foto', cat: "eventos", etiqueta: "EVENTO", titulo: "Aniversario Olivia", arquivo: "fotos/foto-14.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "GESTANTE", titulo: "Chá Revelação", arquivo: "fotos/foto-15.jpg" },
  { tipo: 'foto', cat: "eventos", etiqueta: "EVENTO", titulo: "Casamento Rafaela", arquivo: "fotos/foto-16.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "ENSAIO", titulo: "Ensaio Corporativo", arquivo: "fotos/foto-17.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "GESTANTE", titulo: "Chá Revelação", arquivo: "fotos/foto-18.jpg" },
  { tipo: 'foto', cat: "eventos", etiqueta: "EVENTO", titulo: "Aniversario Olivia", arquivo: "fotos/foto-19.jpg" },
  { tipo: 'foto', cat: "eventos", etiqueta: "EVENTO", titulo: "Aniversario Olivia", arquivo: "fotos/foto-20.jpg" },
  { tipo: 'foto', cat: "ensaios", etiqueta: "ENSAIO", titulo: "Ensaio Corporativo", arquivo: "fotos/foto-21.jpg" },
  { tipo: 'foto', cat: "eventos", etiqueta: "EVENTO", titulo: "Casamento Rafaela", arquivo: "fotos/foto-22.jpg" },
  { tipo: 'foto', cat: "eventos", etiqueta: "EVENTO", titulo: "Aniversario Olivia", arquivo: "fotos/foto-23.jpg" },
];
