# Relatório de entrega · BLADE Barber Club

## Abrangência

Foram exploradas **duas rotas HTML**. O inventário documenta 16 superfícies comerciais e de navegação e 14 interfaces ou comportamentos funcionais. A matriz reúne esses estados em 29 frentes de cobertura. Os perfis do Chrome foram descartáveis e o fluxo usou dados fictícios. [Inventário](system-inventory.md) · [Matriz](coverage-matrix.md) · [Checklist](checklist.md)

| Entrega | Quantidade | Resolução |
|---|---:|---|
| Capturas desktop em PNG | 46 | 3840×2160 |
| Capturas mobile em PNG | 55 | 1170×2532 |
| Composições PNG com alfa | 46 | 2160×1120 |
| Monitor independente em PNG | 46 | 1588×1056 |
| Smartphone independente em PNG | 46 | 456×951 |

| Vídeo | Duração | Quadros | Resolução | FPS | Codec | Tamanho |
|---|---:|---:|---|---:|---|---:|
| [blade-desktop.mp4](../videos/blade-desktop.mp4) | 129.37 s | 3881 | 1920×1080 | 30/1 | h264 | 24,74 MiB |
| [blade-mobile.mp4](../videos/blade-mobile.mp4) | 169.43 s | 5083 | 1170×2532 | 30/1 | h264 | 59 MiB |
| [blade-showcase-animated.mp4](../animations/blade-showcase-animated.mp4) | 72.00 s | 2160 | 2160×1120 | 30/1 | h264 | 8,57 MiB |
| [blade-showcase-animated-transparent.webm](../animations/blade-showcase-animated-transparent.webm) | 72.00 s | 2160 | 2160×1120 | 30/1 | vp9 | 15,38 MiB |

Os arquivos da entrega somavam aproximadamente **296,68 MiB** na consolidação, excluindo os intermediários. Os MP4 usam yuv420p e faststart. O WebM VP9 tem alfa verificado por extração de plano após a decodificação. Os quatro arquivos são silenciosos. [Manifesto](capture-manifest.json) · [Capítulos](video-chapters.md)

## Captura e validação

- **Ambiente** · Build React/Vite local. Desktop em 1920×1080 CSS, PNG a 2× e vídeo a 1×. Mobile real em 390×844 CSS, a 3× nas imagens e nos vídeos, com toque. Playwright, Chrome, CDP, Sharp, FFmpeg e FFprobe. Os dispositivos reaproveitam as molduras padronizadas do portfólio BRASA.
- **Movimento** · O relógio virtual avançou em intervalos de aproximadamente 33,33 ms. O CDP registrou cada quadro do navegador. A rolagem recebeu aceleração e desaceleração controladas, e o ScrollTrigger original resolveu pinning e scrub. As animações CSS avançaram no relógio da captura. O piloto de 543 quadros foi revisado antes das jornadas. A verificação de 11 s da sequência cinematográfica encontrou 330 imagens distintas em 330 quadros. Os saltos de navegação distantes aparecem como cortes de capítulo.
- **Skills** · Browser para preparar a inspeção e diagnosticar a conexão ao navegador integrado. GSAP Core, Timeline, ScrollTrigger, React, Plugins e Performance para mapear entrada, contexto e scroll. Frontend Atlas e UI/UX Pro Max para enquadrar movimento e estados responsivos. Design para reutilizar proporções e validar a consistência das molduras.
- **Inspeção funcional** · 32 desktop e 33 mobile verificações na inspeção. A suíte existente passou em 11 testes. A reserva local verificou data, início, duração e barbeiro. A limpeza confirmou o estado de sucesso na interface real. A suíte gerou as imagens diagnósticas usuais em test-results/, pasta ignorada do projeto.
- **Revisão visual** · Imagens revistas em grades e estados críticos a tamanho maior. Vídeos amostrados ao longo da edição, com decodificação de todos os quadros, teste de tela preta e comparação dos timestamps de apresentação. As pausas do piloto integram a leitura. O loop permaneceu 3 s por composição e usou fades de 600 ms. A comparação dos PNGs intermediários confirmou molduras imóveis e fechamento no quadro inicial.
- **Playback no Chrome** · Os quatro vídeos chegaram ao fim em reprodução automatizada acelerada. O manifesto registra eventos e quadros que a tela não apresentou durante esse teste.
- **Abertura a 1×** · Foram executadas amostras a velocidade normal. O Chrome informou 1/372 quadros descartados no desktop e 0/373 no mobile neste equipamento.

## Limites e preservação

- Agendamento, confirmação e persistência são recursos da demonstração. Login, cadastro, área do cliente, gestão individual de reservas, pagamentos e painel administrativo estão ausentes. O contato comercial por WhatsApp está desconfigurado, conforme exibido pela própria aplicação.
- O navegador integrado retornou uma falha de configuração da sessão. A captura usou Playwright com o Chrome instalado. O iframe do Maps requereu rede autorizada de leitura e as peças cartográficas aparecem depois de carregadas. O build emitiu dois avisos de empacotamento de diretivas do Lucide.
- A comparação SHA-256 confirmou a preservação dos arquivos de produção. O status Git fora de portfolio-assets permaneceu igual. Nenhum commit, push ou publicação foi realizado. [Git inicial](git-before.txt) · [Git final](git-after.txt) · [Hashes iniciais](source-before.sha256) · [Hashes finais](source-after.sha256)

## Integração e automação

O índice explica como posicionar os dispositivos independentemente, trocar suas telas e reproduzir o processo de captura. [README](../README.md) · [Scripts](../scripts/) · [Geometria e ordenação](../templates/showcase-layout.json)
