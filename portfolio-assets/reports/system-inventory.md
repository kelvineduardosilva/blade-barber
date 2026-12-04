# Inventário do BLADE Barber Club

Build React/Vite com duas entradas HTML, fontes Barlow Condensed e Inter locais, 38 fotografias WebP e animação GSAP com ScrollTrigger. O percurso principal começa em `/`, segue as âncoras da mesma página e termina em `/privacidade/`. A confirmação registra a ocupação de um horário no navegador. A interface apresenta essa operação como simulação.

| Seção ou interface | Rota ou acesso | Estado a registrar | Desktop | Mobile | PNG / vídeo | Importância |
|---|---|---|---|---|---|---|
| Navbar e navegação | `/` · cabeçalho | Navegação principal e CTA após a entrada | Sim | CTA e menu | Sim / sim | Alta |
| Menu mobile | Botão Abrir menu | Expandir e fechar | N/A | Sim | Sim / sim | Alta |
| Hero e entrada | `/#inicio` | Entrada de texto, máquina e abertura em repouso | Sim | Fotos e layout próprios | Sim / sim | Alta |
| Sequência do Hero | Rolar dentro do Hero fixado | Frente, lateral, detalhe, lâmina, corte e resultado, com mensagem final | Sim | Sim | Sim / sim | Alta |
| A BLADE | `/#sobre` | Salão e proposta da marca | Sim | Sim | Sim / sim | Alta |
| Serviços | `/#servicos`, `/#servico-*` | Seis serviços, descrições, fotos, preços e duração | Sim | Sim | Sim / sim | Alta |
| Galeria | `/#galeria` | Seis estilos | Sim | Sim | Sim / sim | Alta |
| Galeria ampliada | Ampliar foto | Diálogo, foto seguinte, teclado (desktop), gesto (mobile), fechar | Sim | Sim | Sim / sim | Alta |
| Equipe | `/#equipe` | Rafael, Lucas, André, especialidades e foto coletiva | Sim | Sim | Sim / sim | Alta |
| Acesso ao agendamento | `/#agendamento` · CTA do cabeçalho | Etapa inicial e indicador de progresso | Sim | Sim | Sim / sim | Alta |
| Atalhos nos cartões | Agendar serviço / Agendar com profissional | Serviço pré-selecionado com avanço de etapa ou profissional já indicado | Sim | Sim | Sim / sim | Média |
| Serviço no simulador | Primeira etapa | Escolher e trocar o serviço. Resumo corrige duração e preço | Sim | Sim | Sim / sim | Alta |
| Profissional no simulador | Segunda etapa | Seleção nominal e qualquer profissional disponível | Sim | Sim | Sim / sim | Alta |
| Calendário | Terceira etapa | Mês seguinte/anterior, dias anteriores e domingos bloqueados | Sim | Sim | Sim / sim | Alta |
| Data e horário | Selecionar datas e depois horário | Recalcular oferta, distinguir bloqueios e selecionar horário | Sim | Sim | Sim / sim | Alta |
| Identificação | Quarta etapa | Erros, máscara, nome e telefone fictícios, observações | Sim | Sim | Sim / sim | Alta |
| Revisão | Quinta etapa | Serviço, profissional, data, hora, duração, preço, identificação e retorno com dados preservados | Sim | Sim | Sim / sim | Alta |
| Confirmação | Confirmar simulação | Ícone animado, referência BL, resumo e nova simulação | Sim | Sim | Sim / sim | Alta |
| Persistência de ocupação | Reabrir agenda após recarregar | Horário indisponível após confirmar na mesma origem | Sim | Sim | Sim / sim | Alta |
| Diferenciais | `/#diferenciais` | Ferramentas, produtos e cadeira | Sim | Sim | Sim / sim | Média |
| Ambientes | `/#ambientes` | Recepção, estação e fachada | Sim | Sim | Sim / sim | Alta |
| Processo | `/#como-agendar` | Progresso vinculado à rolagem | Sim | Sim | Sim / sim | Média |
| Avaliações | `/#avaliacoes` | Avaliações com identificação ilustrativa | Sim | Sim | Sim / sim | Média |
| FAQ | `/#perguntas` | Abrir e fechar uma resposta | Sim | Sim | Sim / sim | Média |
| CTA final | Banner após FAQ | Fotografia e chamada para simular | Sim | Sim | Sim / sim | Alta |
| Localização | `/#localizacao` | Ribeirão Preto e o iframe original do Google Maps | Sim | Sim | Sim / sim, conforme rede | Alta |
| Rodapé | Final de `/` | Horários, navegação, política e créditos | Sim | Sim | Sim / sim | Alta |
| Privacidade | `/privacidade/` | Entrada de rota e explicação dos dados | Sim | Sim | Sim / sim | Média |
| Limpar simulações | Botão na seção 4 de `/privacidade/` | Confirmação da limpeza do contexto descartável | Sim | Sim | Sim / sim | Alta |
| Voltar ao site | Link da política | Retorno a `/` e encerramento no rodapé | Sim | Sim | Sim / sim | Média |

O catálogo usa seleção única. O item Corte + barba é um serviço combinado, com 60 min e R$ 75. O projeto tem cartões de profissionais e galeria de estilos. O calendário aplica as regras de data, intervalo, duração e ocupação do simulador em America/Sao_Paulo.

**Não aplicável** · login, cadastro, recuperação de senha, edição de perfil, área do cliente, lista de reservas, histórico, detalhes pós-sessão, reagendamento, cancelamento individual, painel administrativo, pagamento, e-mail no formulário, seleção múltipla, calendário externo, perfil detalhado em rota ou modal, avaliação real, antes/depois identificado, drawer e bottom sheet.

**Condicional** · a opção de WhatsApp depende de configuração comercial. O build local mostra a mensagem de configuração ausente. O mapa é um recurso externo apenas de leitura. A matriz acompanha a cobertura efetiva de cada entrega.
