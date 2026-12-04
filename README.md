# BLADE Barber Club

Demonstração comercial da Cypher Sistemas, desenvolvida com React, Vite, TypeScript, CSS, GSAP e ScrollTrigger. Os ícones de interface usam Lucide. As famílias Barlow Condensed e Inter são servidas localmente em WOFF2.

## Desenvolvimento e produção

```sh
npm ci
npm run dev
npm run build
npm run preview
```

O projeto requer Node.js 22.12 ou superior. No PowerShell com execução de scripts desabilitada, use `npm.cmd`.

Para visualizar o site, rode `npm run dev` e abra o endereço exibido no terminal (por padrão, `http://localhost:5173/`). O Vite compila o React e o TypeScript usados pelo `index.html`. Para conferir a versão compilada, rode `npm run build` e depois `npm run preview`.

## Organização

- `src/Hero.tsx` contém a entrada cinematográfica e a sequência de fotografias 2D controlada pela rolagem. Desktop e mobile carregam conjuntos distintos. A preferência do sistema por movimento reduzido mantém o Hero navegável sem fixação.
- `src/catalog.ts` centraliza serviços, preços, durações, profissionais, horários e configuração comercial. `src/Booking.tsx` e `src/schedule.ts` implementam as cinco etapas, a disponibilidade e a persistência demonstrativa.
- `public/images/` reúne 38 WebPs. O Hero usa `hero/desktop`, `hero/mobile` e `hero/elements`. As demais imagens estão em `ambientes`, `servicos`, `galeria`, `equipe`, `detalhes` e `banners`. O banner usa a fotografia panorâmica 38 enviada separadamente.
- Os PNGs originais foram preservados no diretório local `.photo-originals/`, fora do build. Com esses originais disponíveis, `node scripts/optimize-photos.mjs` regenera os WebPs e verifica o alfa da máquina.
- `/privacidade/` é uma página estática com entrada própria. Ela descreve o simulador, o acesso a terceiros e a opção de limpar os horários simulados deste navegador.

## Agendamento demonstrativo

O calendário usa `America/Sao_Paulo`, com horários de início em intervalos de 15 minutos. A disponibilidade considera domingos, horários passados, fechamento, a duração do serviço, ocupações demonstrativas fixas por dia e ocupações locais já confirmadas. A última verificação ocorre na confirmação. Navegadores com Web Locks serializam gravações concorrentes entre abas.

A ocupação persistida no navegador contém data, hora, duração e identificador do barbeiro. Nome, telefone, observações e referência permanecem em memória. O código confirma apenas a simulação. A opção de WhatsApp configura um pedido separado, acionado pelo visitante.

## Testes

Com `npm run preview` em execução na porta 4173, rode `npm test` em outro terminal. A suíte usa Playwright e, no Windows, o Chrome instalado. Para selecionar outro canal ou URL, configure `BLADE_BROWSER` ou `BLADE_TEST_URL`. Em outros sistemas, instale o Chromium do Playwright com `npx playwright install chromium`. As capturas são salvas em `test-results/`.

## Publicação no Render

1. Conecte o repositório ao Render e crie um **Static Site**.
2. Use `npm ci && npm run build` em **Build Command** e `dist` em **Publish Directory**.
3. Configure `VITE_WHATSAPP_NUMBER` somente quando houver um número comercial autorizado. Use `55` + DDD + número, apenas com dígitos. Configure `VITE_PRIVACY_EMAIL` quando o responsável fornecer o canal.
4. Valide a página inicial e `/privacidade/` na URL publicada. A política tem HTML próprio no build, dispensando regra de fallback para SPA.

Para operação comercial, o responsável precisa fornecer o controlador e os canais de atendimento e privacidade e definir como as reservas reais serão recebidas. A configuração de demonstração aponta o mapa para a cidade de Ribeirão Preto. [Documentação de sites estáticos do Render](https://render.com/docs/static-sites)
