/**
 * Single source of truth for copy, navigation, and companion settings.
 */
export const birthdayConfig = {
  site: {
    title: "Happy Birthday, Sharmila",
    description: "A lavender and blush birthday keepsake of photographs, music, letters, and wishes made for Sharmila.",
    themeColor: "#FDF9FC",
    maxPhotoUploadMb: 15,
  },
  person: {
    name: "Sharmila",
    greeting: "Happy Birthday, Sharmila.",
    eyebrow: "A birthday keepsake made just for you",
    intro: "Every photograph holds a little piece of a day worth keeping. I gathered them all here with music, a letter, and a quiet wish for your year ahead.",
    signature: "Made with care, for Sharmila.",
  },
  navigation: [
    { label: "Home", href: "/", icon: "home" },
    { label: "Memories", href: "/memories", icon: "images" },
    { label: "Letter", href: "/letter", icon: "heart" },
    { label: "Surprise", href: "/surprise", icon: "gift" },
    { label: "Journal", href: "/blog", icon: "book-open" },
  ],
  letter: {
    salutation: "Dear Sharmila,",
    message: "Hey Happy Birthday!.. Be happy and stay strong.. I hope you get everything you want. Be you..!✨ Once again happy birthday - from your best friend",
    signOff: "from your best friend ✨",
  },
  memories: {
    eyebrow: "Little things, forever memories",
    heading: "The Memory Room",
    description: "Every captured smile and quiet moment in one place. Open any photograph or add a new memory to stay forever.",
  },
  mascot: {
    label: "Nandhuuuu",
    ariaLabel: "Nandhuuuu, your birthday companion",
    enabled: true,
  },
  surprise: {
    eyebrow: "A birthday ritual",
    heading: "Make a wish, Sharmila.",
    instructions: "Tap each candle flame to blow it out and reveal your birthday wish.",
    modalTitle: "Happy Birthday, Sharmila!",
    modalWish: "May your day feel as warm as your smile and as gentle as your heart.",
    modalCopy: "Here is to quiet joys, bright mornings, and every little thing that makes your year wonderful.",
  },
} as const;
