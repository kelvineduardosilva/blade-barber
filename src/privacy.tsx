import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { business } from './catalog'
import { clearSimulations } from './schedule'
import { Brand } from './ui'

function Privacy() {
  const [cleared, setCleared] = useState(false)
  return <>
    <header className="privacy-header"><div className="shell"><Brand /><a className="button button--outline" href="/">Voltar ao site</a></div></header>
    <main className="privacy shell">
      <p className="eyebrow">BLADE Barber Club</p>
      <h1>Política de Privacidade</h1>
      <p className="privacy-lead">Esta política descreve o funcionamento da demonstração BLADE Barber Club, criada para o portfólio da Cypher Sistemas. Ela abrange a navegação no site, o simulador de agendamento e o acionamento de serviços externos.</p>

      <section><h2>1. Responsável e escopo</h2><p>A BLADE Barber Club é uma marca fictícia. A Cypher Sistemas desenvolveu esta demonstração. A identificação do controlador e do canal oficial para exercício de direitos deverá ser preenchida pelo responsável pela operação antes de qualquer uso comercial real.</p></section>
      <section><h2>2. Dados informados no agendamento</h2><p>O simulador solicita nome, telefone e observações opcionais para apresentar a revisão do agendamento. Esses campos ficam na memória da página e são descartados ao iniciar uma nova simulação, sair da página ou recarregá-la. O simulador funciona sem enviar esses campos a um servidor.</p><p>Use dados fictícios nesta demonstração. O campo de observações dispensa CPF, endereço, dados de saúde e outras informações sensíveis.</p></section>
      <section><h2>3. Finalidades e bases legais</h2><p>As escolhas do fluxo são usadas para validar os campos, montar o resumo e calcular a disponibilidade simulada. Se houver uma operação comercial e o visitante solicitar atendimento, o controlador deverá identificar e informar a base legal aplicável. Procedimentos preliminares solicitados pelo titular e consentimento, nas hipóteses cabíveis, constam no art. 7º da LGPD. <a href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm" target="_blank" rel="noopener noreferrer">Lei nº 13.709/2018</a></p></section>
      <section><h2>4. Cookies, armazenamento local e retenção</h2><p>A aplicação não instala cookies próprios nem integra ferramentas de análise ou rastreamento. O armazenamento local do navegador pode salvar a data, o horário inicial, a duração e o identificador do barbeiro para simular horários ocupados. Nome, telefone, observações e código de referência ficam fora desse armazenamento.</p><p>O armazenamento de sessão pode guardar apenas a posição da rolagem na aba para que você retome a leitura ao atualizar a página. Horários passados são desconsiderados na consulta e os registros de datas anteriores são descartados na gravação seguinte. Você pode apagar todos os horários simulados neste navegador a qualquer momento.</p>
        <button className="button button--outline" onClick={() => { clearSimulations(); setCleared(true) }}>Limpar simulações deste navegador</button>
        {cleared && <p role="status">Os horários simulados neste navegador foram limpos.</p>}
      </section>
      <section><h2>5. Dados técnicos de navegação</h2><p>Ao servir páginas e imagens, o provedor de hospedagem pode processar informações técnicas como endereço IP, horário, navegador e páginas solicitadas para operar e proteger a infraestrutura. O site não usa esses dados para formar perfis de visitantes. A retenção e o acesso a logs de infraestrutura dependem das configurações e termos do provedor de hospedagem.</p></section>
      <section><h2>6. Google Maps</h2><p>O mapa de Ribeirão Preto é carregado automaticamente ao abrir a página inicial. Nesse momento, o Google recebe dados técnicos da conexão e pode usar cookies conforme as preferências e políticas dele. Para apagar cookies já gravados pelo Google, use as configurações do navegador. <a href="https://policies.google.com/privacy?hl=pt-BR" target="_blank" rel="noopener noreferrer">Política de Privacidade do Google</a></p></section>
      <section><h2>7. WhatsApp</h2><p>Quando houver número comercial configurado, a opção de solicitar atendimento abrirá uma conversa no WhatsApp com uma mensagem sugerida. A mensagem pode incluir nome, serviço, profissional, data, horário e valor. Você pode editar a mensagem e decidir se deseja enviá-la pelo WhatsApp. A abertura do aplicativo não confirma uma reserva. <a href="https://www.whatsapp.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Política de Privacidade do WhatsApp</a></p></section>
      <section><h2>8. Compartilhamento e transferências internacionais</h2><p>Os campos digitados no simulador não são compartilhados pela aplicação. O carregamento do mapa estabelece uma conexão com o Google. Ao solicitar atendimento pelo WhatsApp, a conexão é feita com o serviço de mensageria. Esses fornecedores podem tratar os dados recebidos em outros países, conforme as políticas próprias. O responsável por eventual operação comercial deverá avaliar e documentar os compartilhamentos e transferências decorrentes das integrações que adotar.</p></section>
      <section><h2>9. Segurança e exclusão</h2><p>O simulador limita a persistência ao necessário para representar horários ocupados e mantém os campos pessoais em memória durante o preenchimento. Remova os dados de navegação ou use o botão de limpeza acima para apagar os registros locais. Dados que você optar por enviar a um terceiro ficam sujeitos às políticas dele.</p></section>
      <section><h2>10. Direitos do titular</h2><p>Conforme o art. 18 da LGPD, o titular pode solicitar, quando aplicável, confirmação de tratamento, acesso, correção, portabilidade, anonimização, bloqueio ou eliminação, informações sobre compartilhamento e revogação de consentimento. A exclusão do armazenamento local desta demonstração está disponível no item 4. Ao enviar informações a um serviço externo, consulte também o canal de privacidade desse fornecedor.</p></section>
      <section><h2>11. Crianças e adolescentes</h2><p>A demonstração destina-se a pessoas adultas e não solicita dados de crianças ou adolescentes. Responsáveis legais devem evitar informar dados pessoais de menores no simulador.</p></section>
      <section><h2>12. Atualizações e contato</h2><p>Esta política deve acompanhar alterações no fluxo, na hospedagem ou nas integrações adotadas.</p>{business.privacyEmail ? <p>Canal de privacidade <a href={`mailto:${business.privacyEmail}`}>{business.privacyEmail}</a>.</p> : <p>O canal comercial de privacidade aguarda configuração pelo responsável pela operação.</p>}</section>
      <a className="button button--primary" href="/">Retornar à BLADE</a>
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<Privacy />)
