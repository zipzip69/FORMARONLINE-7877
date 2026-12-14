import type { ReactNode } from "react";
import { ArrowRight, CircleAlert, Cookie } from "lucide-react";
import { Link } from "wouter";
import { BusinessContacts } from "../components/business-contacts";
import { preferenceDays, preferenceKey, useCookiePreferences } from "../components/cookie-preferences";
import { PageHeading } from "../components/layout";
import { consumerLinks, legalLinks } from "../legal-links";

function LegalPage({ index, intro, children }: { index: number; intro: string; children: ReactNode }) {
  const item = legalLinks[index];
  return <><PageHeading slug={item.label} title={item.label} intro={intro}/>
    <div className="wrap legal-layout">
      <nav aria-label="Informação legal e políticas" className="legal-sidebar">
        <h2>Informação e políticas</h2>
        <ul>{legalLinks.map(({path,label}) => <li key={path}><Link href={path} aria-current={path === item.path ? "page" : undefined}>{label}<ArrowRight size={15} aria-hidden="true"/></Link></li>)}</ul>
      </nav>
      <article className="legal-copy">
        <div className="legal-notice"><CircleAlert size={20} aria-hidden="true"/><div><strong>Versão de pré-visualização · 14 de dezembro de 2026</strong><p>Esta versão não aceita inscrições, pagamentos ou pedidos pelo formulário. Não introduza dados pessoais reais no ambiente de testes.</p></div></div>
        {children}
      </article>
    </div>
  </>;
}

export function Legal() {
  return <LegalPage index={0} intro="Identificação do prestador, contactos e acesso às políticas da FORMARONLINE.">
    <h2>Identificação do prestador</h2>
    <p>FORMARONLINE é a designação usada neste sítio de formação profissional e consultoria. A denominação legal do prestador e emitente de faturas, o NIF ou NIPC e os dados de registo comercial, quando aplicáveis, estão por confirmar. A morada abaixo é de contacto; não é apresentada como sede registada nem como estabelecimento aberto ao público.</p>
    <h2>Contactos gerais</h2><BusinessContacts/>
    <h2>Catálogo e certificação</h2><p>Consultar o catálogo não reserva lugares nem celebra um contrato. As ligações institucionais não implicam parceria, certificação ou autorização. A informação sobre certificação da entidade e habilitações exigidas para cada formação deve ser confirmada antes da abertura das inscrições.</p>
    <h2>Acessibilidade</h2><p>Se encontrar uma dificuldade de acesso ao sítio ou precisar de informação noutro formato, pode usar os contactos gerais acima. Não é feita nesta versão uma declaração de conformidade em matéria de acessibilidade.</p>
  </LegalPage>;
}

export function Privacy() {
  return <LegalPage index={1} intro="O que acontece nesta pré-visualização e quais são os seus direitos em matéria de dados pessoais.">
    <h2>Quem é responsável pelo tratamento</h2><p>A identidade da entidade responsável pelo tratamento e o contacto dedicado à proteção de dados estão por confirmar. O endereço <a href="mailto:geral@formaronline.pt">geral@formaronline.pt</a> é um contacto geral, não um contacto de encarregado de proteção de dados. Não envie documentos ou dados sensíveis para testar o sítio.</p>
    <h2>O que acontece nesta versão</h2>
    <ul><li><strong>Consulta de páginas:</strong> o navegador faz pedidos técnicos para carregar as páginas e obter os conteúdos. A infraestrutura de pré-visualização pode tratar dados técnicos de ligação, como o endereço IP e dados do navegador; os registos e respetivos prazos da infraestrutura não estão confirmados.</li>
    <li><strong>Formulário de contacto:</strong> o envio pelo sítio está desativado.</li>
    <li><strong>Área reservada:</strong> destina-se a contas de teste autorizadas. A autenticação utiliza o identificador da conta, credenciais de teste e, quando exigido, um código de segundo fator. A sessão permite controlar o acesso às áreas de teste.</li>
    <li><strong>Cookies:</strong> a escolha sobre tecnologias essenciais é guardada no seu navegador, se o permitir. Não é enviada ao servidor. Consulte a <Link href="/politica-de-cookies">política de cookies</Link>.</li></ul>
    <p>As ferramentas do editor da plataforma de pré-visualização são distintas do sítio público. As ligações para serviços externos só abrem quando as segue; a partir daí, aplicam-se as políticas desses serviços.</p>
    <h2>Os seus direitos</h2><p>Nos termos do RGPD e consoante o tratamento, pode pedir acesso, retificação, apagamento, limitação ou portabilidade dos dados e opor-se ao tratamento. Quando a base for o consentimento, pode retirá-lo a qualquer momento, sem afetar a licitude do tratamento anterior. Tem também direito a reclamar junto da <a href={consumerLinks.privacy}>Comissão Nacional de Proteção de Dados (CNPD)</a>.</p>
    <h2>O que falta confirmar antes da publicação</h2><p>A política definitiva deve indicar, por finalidade, as categorias de dados, as bases jurídicas, os destinatários, os prazos de conservação e as eventuais transferências internacionais e respetivas garantias. Deve esclarecer ainda a obrigatoriedade de fornecer dados, eventuais decisões automatizadas e o canal para exercício de direitos.</p>
  </LegalPage>;
}

export function Cookies() {
  const open = useCookiePreferences();
  return <LegalPage index={2} intro="Tecnologias usadas pelo sítio e como gerir a preferência neste navegador.">
    <h2>O que está ativo</h2><p>O sítio não ativa tecnologias opcionais de estatísticas, publicidade ou conteúdos externos incorporados. As ligações externas não instalam serviços de terceiros no sítio. Os cookies de autenticação não são necessários para consultar o catálogo e só são usados na área reservada de testes.</p>
    <h2>Inventário do sítio</h2>
    <dl className="legal-inventory">
      <div><dt><code>{preferenceKey}</code></dt><dd><strong>Armazenamento local · FORMARONLINE.</strong> Regista apenas a opção por tecnologias essenciais, a versão e a data de expiração. A escolha é válida durante {preferenceDays} dias e o registo é descartado quando o sítio volta a verificar uma preferência expirada. Não contém um identificador de visitante; não é enviado ao servidor nem partilhado com terceiros.</dd></div>
      <div><dt><code>formaronline.session_token</code> e <code>formaronline.dont_remember</code></dt><dd><strong>Cookies próprios · sessão de teste.</strong> Mantêm a autenticação durante a sessão do navegador, sem opção de memorização. A sessão de teste no servidor expira ao fim de oito horas, mesmo se o navegador continuar aberto.</dd></div>
      <div><dt><code>formaronline.two_factor</code></dt><dd><strong>Cookie próprio · verificação em dois passos.</strong> Usado quando a autenticação de teste exige um segundo fator. Dura até três minutos.</dd></div>
    </dl>
    <p>Em HTTPS, os nomes dos cookies de autenticação começam por <code>__Secure-</code>. A lista descreve o código do sítio e não as ferramentas do editor ou outros serviços acessíveis por ligação externa.</p>
    <h2>Gerir preferências</h2><p>Pode guardar ou apagar a escolha nas preferências de cookies, também disponíveis no rodapé. Apagar a preferência não ativa tecnologias opcionais. Se bloquear cookies de sessão no navegador, a área reservada pode deixar de funcionar.</p>
    <button className="button button-outline" onClick={open}><Cookie size={18} aria-hidden="true"/> Preferências de cookies</button>
  </LegalPage>;
}

export function Terms() {
  return <LegalPage index={3} intro="Informação sobre as condições a apresentar antes de abrir as inscrições online.">
    <h2>Não há contratação nesta versão</h2><p>O catálogo é informativo. Não há compromisso de compra, reserva de vaga ou emissão de fatura através deste sítio. Este texto não é uma proposta contratual.</p>
    <h2>Informação antes de uma futura inscrição</h2><p>Antes de contratar serão identificados o prestador, a formação e a edição, os objetivos, as condições de acesso, o calendário, a modalidade e a duração, a eventual certificação, o preço total com impostos e demais encargos aplicáveis, os meios de pagamento e as regras de execução, cancelamento e reembolso. Quando existirem conteúdos ou serviços digitais, serão indicados os requisitos técnicos, as condições de acesso e a informação de conformidade que se aplique.</p>
    <h2>Como deverá funcionar a contratação</h2><p>Antes de confirmar, o cliente deverá poder rever e corrigir os dados, consultar as condições e perceber se a inscrição implica pagamento. A confirmação e as condições aplicáveis deverão ser entregues em suporte duradouro, por exemplo, por e-mail com o documento contratual.</p>
    <h2>Consumidores e clientes profissionais</h2><p>O regime de proteção do consumidor aplica-se à pessoa singular que contrata para fins alheios à sua atividade profissional. As condições para empresas e outros clientes profissionais deverão ser identificadas separadamente. Nenhuma condição pode afastar direitos imperativos do consumidor.</p>
    <p>Se for consumidor, consulte também a informação sobre <Link href="/livre-resolucao">livre resolução</Link> e <Link href="/apoio-ao-consumidor">reclamações e resolução de litígios</Link>.</p>
  </LegalPage>;
}

const withdrawalModel = `À atenção de [nome do prestador, morada e endereço de correio eletrónico]:

Pela presente comunico que resolvo o contrato relativo à prestação do seguinte serviço: [designação do serviço ou formação].

Contrato celebrado em: [data]
Nome do(s) consumidor(es): [nome]
Endereço do(s) consumidor(es): [morada]
Assinatura do(s) consumidor(es) (apenas se comunicado em papel):
Data: [data]`;

export function Withdrawal() {
  return <LegalPage index={4} intro="O direito de desistir de um contrato à distância e o modelo de declaração para serviços.">
    <h2>Prazo e forma de exercício</h2><p>Em regra, num contrato de prestação de serviços celebrado à distância, o consumidor dispõe de 14 dias, contados a partir da celebração, para resolver o contrato sem indicar o motivo. Se não lhe for prestada a informação legal sobre este direito, o prazo pode prolongar-se nos termos previstos no artigo 10.º do Decreto-Lei n.º 24/2014.</p>
    <p>Pode usar o modelo legal ou outra declaração inequívoca enviada ao prestador dentro do prazo. Guarde comprovativo do envio. Em regra, o prestador deve reembolsar os pagamentos recebidos no prazo de 14 dias a contar da data em que é informado da resolução, sem prejuízo das regras legais aplicáveis.</p>
    <h2>Serviços iniciados a pedido e conteúdos digitais</h2><p>Se pedir expressamente que o serviço comece durante o prazo de livre resolução e depois resolver o contrato, pode ter de pagar o valor proporcional ao que foi prestado, quando se cumpram os requisitos legais. A prestação de um serviço pago só pode levar à perda do direito por execução integral se estiverem reunidas as condições legais, incluindo consentimento prévio e expresso e reconhecimento da perda após execução integral.</p>
    <p>Para conteúdos digitais pagos sem suporte material, as condições são diferentes: o início do fornecimento só afasta o direito quando, entre outros requisitos, houve consentimento prévio e expresso, reconhecimento da perda do direito e confirmação em suporte duradouro. Um curso online não perde automaticamente o direito à livre resolução.</p>
    <h2>Modelo de declaração para serviços</h2><p>Exemplo adaptado da parte B do anexo ao decreto-lei. Pode guardar ou copiar o texto. Nesta pré-visualização não há contratos para resolver e esta página não envia a declaração.</p>
    <pre className="withdrawal-model">{withdrawalModel}</pre>
    <a className="button button-outline" download="modelo-livre-resolucao.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(withdrawalModel)}`}>Descarregar modelo (.txt)</a>
    <p>Consulte o <a href="https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2014-73222992">Decreto-Lei n.º 24/2014, na redação atual</a>.</p>
  </LegalPage>;
}

export function Consumer() {
  return <LegalPage index={5} intro="Onde apresentar uma reclamação e como encontrar a entidade competente para um litígio de consumo.">
    <h2>Contactos e reclamações</h2><p>Para um esclarecimento, consulte os <Link href="/contactos">contactos gerais da FORMARONLINE</Link>. O <a href={consumerLinks.complaints}>Livro de Reclamações Eletrónico</a> é um canal oficial externo. A inscrição do prestador no Livro e a autoridade competente estão por confirmar. O formulário deste sítio não recebe reclamações nesta versão.</p>
    <h2>Resolução alternativa de litígios (RAL)</h2><p>O <a href={consumerLinks.arbitration}>Centro de Informação de Consumo e Arbitragem do Porto (CICAP)</a> é uma referência para a área do Porto. A competência pode depender do domicílio do consumidor, do local da contratação, do valor e da natureza do litígio. A indicação do centro não constitui declaração de adesão nem cláusula de foro exclusivo.</p>
    <p>Se não souber qual é o centro competente, consulte o <a href={consumerLinks.consumer}>Portal do Consumidor</a>. O <a href={consumerLinks.residual}>Centro Nacional de Informação e Arbitragem de Conflitos de Consumo (CNIACC)</a> pode ser competente, designadamente em áreas não abrangidas por outro centro territorial, nos termos do seu regulamento.</p>
    <p>Em litígios de consumo de reduzido valor económico, a lei prevê arbitragem necessária ou mediação quando o consumidor o escolha expressamente junto de um centro competente. A identificação final das entidades aplicáveis ao prestador e às modalidades de contratação fica pendente de confirmação antes da publicação.</p>
  </LegalPage>;
}
