# BLADE Barber Club · Portfólio da Cypher Sistemas

O material documenta o site e o simulador de agendamento em desktop e mobile. As imagens e os vídeos foram produzidos a partir do build local de produção.

| Material | Caminho |
|---|---|
| Capturas desktop e mobile em PNG | [screenshots](screenshots/) |
| Jornadas completas em MP4 | [Desktop](videos/blade-desktop.mp4) · [Mobile](videos/blade-mobile.mp4) |
| Composições transparentes lado a lado | [mockups/combined](mockups/combined/) |
| Dispositivos com capturas, prontos para redimensionar | [Monitor](mockups/desktop-only/) · [Smartphone](mockups/mobile-only/) |
| Apresentação animada | [MP4](animations/blade-showcase-animated.mp4) · [WebM com alfa](animations/blade-showcase-animated-transparent.webm) |
| Molduras vazias, máscaras e geometria | [templates](templates/) |
| Inventário, cobertura, capítulos e validação | [Relatório](reports/validation-report.md) · [Matriz](reports/coverage-matrix.md) · [Capítulos](reports/video-chapters.md) · [Checklist](reports/checklist.md) · [Manifesto](reports/capture-manifest.json) |

## Integração no portfólio

Para uma composição pronta, importe um PNG de `mockups/combined`. Para adaptar a posição e a escala de cada dispositivo a cada breakpoint, importe os dois PNGs individuais com o mesmo identificador. O recorte individual inclui as sombras e conserva a proporção do dispositivo.

Para trocar o conteúdo das telas no site, use `templates/monitor-frame-individual.png` e `templates/smartphone-frame-individual.png` como molduras vazias. Sobreponha a captura no retângulo registrado em [showcase-layout.json](templates/showcase-layout.json). Divida `screenLeft` e `screenTop` pelas dimensões da moldura individual para calcular o posicionamento em porcentagem. Use a largura e a altura da tela de `screens`, as máscaras PNG ou um raio equivalente para recortar as bordas. A ordem, o par de fontes e as dimensões de cada tela estão no mesmo arquivo.

Em uma reprodução automática, aplique `autoplay muted playsinline loop` ao vídeo. Use WebM para exibir o fundo do layout através das áreas transparentes. O MP4 possui fundo sólido. As capturas originais permitem implementar o mesmo fade nas duas telas, mantendo fixas as molduras. Os vídeos de navegação podem ser exibidos com controles e seus próprios pôsteres de Hero.

## Reprodução da automação

Execute os comandos na raiz do BLADE. São usados Node.js, Chrome/Chromium, o Playwright e Sharp já instalados, e dois executáveis FFmpeg/FFprobe. O script procura os executáveis no projeto BRASA ao lado, como nesta produção, ou no PATH. Defina `FFMPEG_PATH` e `FFPROBE_PATH` para outras instalações.

```powershell
npm.cmd run build -- --outDir portfolio-assets/.work/build
npm.cmd run preview -- --host 127.0.0.1 --port 4196 --strictPort --outDir portfolio-assets/.work/build
```

Em outro terminal, rode uma sessão de captura por vez. A inspeção e o piloto ficam em `.work`.

```powershell
node portfolio-assets/scripts/capture.mjs survey desktop
node portfolio-assets/scripts/capture.mjs survey mobile
node portfolio-assets/scripts/capture.mjs pilot desktop
node portfolio-assets/scripts/capture.mjs stills desktop
node portfolio-assets/scripts/capture.mjs stills mobile
node portfolio-assets/scripts/capture.mjs video desktop
node portfolio-assets/scripts/capture.mjs video mobile
node portfolio-assets/scripts/showcase.mjs all
node portfolio-assets/scripts/review.mjs all
node portfolio-assets/scripts/validate.mjs all
node portfolio-assets/scripts/playback.mjs
node portfolio-assets/scripts/report.mjs
```

- `config.mjs` define URL, nome, saída, dimensões CSS, escalas, qualidade, velocidade e hora civil de teste. Configure `PORTFOLIO_URL`, `PORTFOLIO_PROJECT`, `PORTFOLIO_OUTPUT`, `PORTFOLIO_BROWSER`, `PORTFOLIO_FPS`, `PORTFOLIO_CRF`, `PORTFOLIO_PACE`, `PORTFOLIO_SCROLL_SPEED` e `PORTFOLIO_EPOCH` quando necessário.
- `capture-engine.mjs` controla contexto, relógio, animações CSS, rolagem, interação e gravação. `blade-journey.mjs` contém capítulos, seletores, dados fictícios e verificações da BLADE. Em outro projeto, adapte a jornada, a lista de origens de leitura na política de rede e os estados esperados. Se mover a data inicial, ajuste também as datas e horários da jornada.
- `PORTFOLIO_RESUME=1` reaproveita segmentos concluídos e reconstrói o estado da interface pela jornada. Use `PORTFOLIO_CHAPTERS` com os IDs separados por vírgulas para refazer capítulos específicos. `PORTFOLIO_STILLS` seleciona PNGs a atualizar. Com mudanças na jornada, dimensões ou fontes, execute a captura completa correspondente antes de reaproveitar trechos anteriores.
- `showcase.mjs` aceita `stills`, `animation`, `mp4` ou `webm`. Configure `PORTFOLIO_HOLD` e `PORTFOLIO_FADE` para outras durações. Reaproveite os frames de transição com `PORTFOLIO_RESUME=1` somente com as mesmas imagens, ordem, duração e taxa de quadros.
- Se o Google Maps aparecer antes dos blocos cartográficos, `node portfolio-assets/scripts/map-stills.mjs` recaptura localização e rodapé desktop com o relógio real. Para atualizar só as composições atingidas, defina `PORTFOLIO_SHOWCASE_STILLS` com os IDs e execute `showcase.mjs refresh`. Reexporte os vídeos do loop com as transições atualizadas.
- `.work` contém build, trechos, amostras de revisão e frames intermediários. Preserve essa pasta enquanto estiver retomando uma produção. A integração com o site da Cypher usa as pastas de entrega.
