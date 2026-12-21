import { Link } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { VERSAO_POLITICA } from "@/lib/consentimento";

// Texto-base da política de privacidade (LGPD, Lei 13.709/2018).
// Antes de ir para o domínio oficial, a Place deve revisar com o jurídico.
const ENCARREGADO = { nome: "Renan Falcão", email: "renan.mkt@placebrokers.com.br" };

const SECOES = [
  ["Quem somos", [
    "A Place Brokers Negócios Imobiliários (CRECI 18303-J), com escritório na R. Bruno Veloso, 333, apto 2, Boa Viagem, Recife/PE, é a controladora dos dados pessoais coletados neste site.",
  ]],
  ["Quais dados coletamos", [
    "Quando você preenche um formulário: nome, telefone (WhatsApp), e-mail, o empreendimento de interesse e a mensagem que escrever. No formulário de venda, também os dados do imóvel que você quer vender.",
    "Quando você navega: quais empreendimentos foram abertos e quando, ligados a um código aleatório guardado no seu navegador (não é o seu nome). Usamos isso para saber quais imóveis interessam mais. Não usamos cookies de publicidade.",
    "Quando você se candidata pelo Trabalhe conosco: nome, telefone, e-mail, unidade e área de interesse, CRECI e LinkedIn se informar, a mensagem e o currículo em PDF.",
    "Se você faz parte da equipe da Place (corretor, gerente, administrador ou outro cargo interno): dados de cadastro, CRECI quando houver, acessos ao sistema, tentativas de login sem sucesso, os leads recebidos e o registro de cada distribuição de lead (quem recebeu, quando e por qual regra).",
  ]],
  ["Para que usamos", [
    "Para um corretor da Place falar com você sobre o empreendimento que você escolheu, tirar dúvidas e agendar visitas ou reuniões.",
    "Para liberar o material completo dos empreendimentos (galeria, plantas e condições) depois do cadastro.",
    "Para mandar avisos de lançamentos com o seu perfil, só se você marcar essa opção. Você pode pedir para parar a qualquer momento.",
    "Candidaturas: para o RH da Place avaliar o seu perfil e falar com você sobre vagas. Só o RH e a administração veem o currículo, que fica guardado sem acesso público.",
  ]],
  ["Base legal", [
    "Contato sobre o imóvel e avisos de lançamento: o seu consentimento, dado ao marcar a caixa do formulário.",
    "Segurança do site e prevenção de fraudes (por exemplo, bloqueio de robôs): legítimo interesse da Place.",
  ]],
  ["Com quem compartilhamos", [
    "Com o corretor e o gerente da Place responsáveis pelo seu atendimento. O corretor é escolhido pela ordem de chegada do dia e pelo empreendimento em que ele atua, e cada distribuição fica registrada.",
    "Com a construtora do empreendimento, só quando você avançar para proposta ou análise de crédito.",
    "Com os serviços que hospedam o site e o banco de dados (Vercel, Render e Supabase) e enviam os e-mails (Resend), que só guardam os dados para a Place. Não vendemos nem alugamos seus dados.",
  ]],
  ["Transferência internacional", [
    "O banco de dados fica em servidores nos Estados Unidos. A transferência segue o art. 33 da LGPD, com fornecedores que adotam medidas de segurança e confidencialidade.",
  ]],
  ["Por quanto tempo guardamos", [
    "Enquanto durar o atendimento e por até 2 anos depois do último contato, ou pelo prazo que a lei exigir em caso de compra.",
    "Candidaturas: por até 1 ano depois do envio, para vagas futuras. Você pode pedir para apagar antes.",
  ]],
  ["Seus direitos", [
    "Você pode pedir a qualquer momento: confirmação de que tratamos seus dados, acesso, correção, anonimização ou exclusão, portabilidade, informação sobre com quem compartilhamos e a revogação do consentimento (art. 18 da LGPD).",
    "Também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).",
  ]],
  ["Segurança", [
    "O acesso aos dados é restrito à equipe que precisa deles, com login, senha e registro de tentativas suspeitas. O registro das distribuições de leads não pode ser alterado nem apagado. O site usa conexão segura (HTTPS).",
  ]],
];

export default function PrivacidadePage() {
  usePageTitle("Política de privacidade");
  return (
    <main className="pb-editorial-page mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
      <p className="text-[12px] font-medium uppercase tracking-[0.22em] text-gold">LGPD</p>
      <h1 className="mt-3 font-sans text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Política de privacidade</h1>
      <p className="mt-3 text-[14px] text-ink-3">Versão de {VERSAO_POLITICA.split("-").reverse().join("/")}</p>

      <div className="mt-10 space-y-8">
        {SECOES.map(([titulo, paragrafos]) => (
          <section key={titulo}>
            <h2 className="text-lg font-semibold">{titulo}</h2>
            {paragrafos.map((p) => <p key={p} className="mt-2 text-[15px] leading-relaxed text-ink-2">{p}</p>)}
          </section>
        ))}
        <section>
          <h2 className="text-lg font-semibold">Como falar com a gente</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
            O encarregado pelo tratamento de dados da Place é {ENCARREGADO.nome}. Para exercer seus direitos ou tirar dúvidas sobre seus dados, escreva para{" "}
            <a href={`mailto:${ENCARREGADO.email}`} className="text-gold underline underline-offset-2">{ENCARREGADO.email}</a>{" "}
            ou fale pelo <Link to="/contato" className="text-gold underline underline-offset-2">contato</Link>. Respondemos em até 15 dias.
          </p>
        </section>
      </div>
    </main>
  );
}
