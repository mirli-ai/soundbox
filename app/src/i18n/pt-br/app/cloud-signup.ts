import type { cloudSignupText } from "../../en/app/cloud-signup";
import type { TranslationOf } from "../../messages";

const cloudSignup: TranslationOf<typeof cloudSignupText> = {
  title: "Mirli Cloud",
  description:
    "O Mirli completo, sem precisar de placa de vídeo. Crie efeitos sonoros, música e vozes nas nossas GPUs e pague só pelo que gerar. Ainda não está aberto.",
  email: "E-mail",
  emailPlaceholder: "voce@exemplo.com",
  join: "Entrar na lista de espera",
  note: "Um único e-mail quando abrir, mais nada. O link nele tira você da lista.",
  joined: "<b>Você está na lista.</b> Vamos mandar um único e-mail para {email}, quando o Mirli Cloud abrir.",
  anotherAddress: "Usar outro endereço",
  surveyIntro: "<b>Você está na lista.</b> Quatro perguntas rápidas, todas opcionais.",
  skip: "Pular",
  send: "Enviar",
  survey: {
    use: {
      label: "O que você criaria?",
      options: { music: "Música", voice: "Vozes", sfx: "Efeitos sonoros", mix: "Um pouco de tudo" },
    },
    made_for: {
      label: "Para que seria?",
      options: {
        videos: "Vídeos",
        games: "Jogos",
        podcasts: "Podcasts",
        music: "Música",
        other: "Outra coisa",
      },
    },
    gpu: {
      label: "Você tem uma placa de vídeo que roda IA?",
      options: { yes: "Sim", no: "Não", unsure: "Não sei" },
    },
    heard: {
      label: "Como você conheceu o Mirli?",
      options: {
        search: "Busca",
        social: "YouTube ou redes sociais",
        github: "GitHub",
        friend: "Indicação de alguém",
        other: "Outro lugar",
      },
    },
  },
};

export default cloudSignup;
