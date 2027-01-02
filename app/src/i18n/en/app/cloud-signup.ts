import { area } from "../../messages";

/** The waitlist dialog for Mirli Cloud, the hosted version. "Mirli Cloud" is a name. */
export const cloudSignupText = area("cloudSignup", {
  title: "Mirli Cloud",
  description:
    "All of Mirli, no graphics card needed. Make sound effects, music and voices on our GPUs and pay only for what you make. It isn't open yet.",
  email: "Email",
  emailPlaceholder: "you@example.com",
  /** Button. */
  join: "Join the waitlist",
  note: "One email when it opens, nothing else. The link in it takes you off the list.",
  /** `<b>` is bold. `{email}` is the address that joined. */
  joined: "<b>You're on the list.</b> We'll email {email} once, when Mirli Cloud opens.",
  /** Button. */
  anotherAddress: "Use another address",
  /** Over the four questions below, shown right after joining. */
  surveyIntro: "<b>You're on the list.</b> Four quick questions, all optional.",
  /** Buttons under the questions. */
  skip: "Skip",
  send: "Send",
  /** Each question, and the answers to pick from. */
  survey: {
    use: {
      label: "What would you make?",
      options: { music: "Music", voice: "Voices", sfx: "Sound effects", mix: "A mix" },
    },
    made_for: {
      label: "What is it for?",
      options: {
        videos: "Videos",
        games: "Games",
        podcasts: "Podcasts",
        music: "Music",
        other: "Something else",
      },
    },
    gpu: {
      label: "Do you have a graphics card that runs AI?",
      options: { yes: "Yes", no: "No", unsure: "Not sure" },
    },
    heard: {
      label: "How did you hear about Mirli?",
      options: {
        search: "Search",
        social: "YouTube or social",
        github: "GitHub",
        friend: "A friend",
        other: "Somewhere else",
      },
    },
  },
});
