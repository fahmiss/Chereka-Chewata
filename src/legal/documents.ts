export const LEGAL_EFFECTIVE_DATE = '24 December 2026';

export type LegalBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'bullets'; items: string[] };

export const privacyPolicy: LegalBlock[] = [
  { type: 'paragraph', text: `Effective date: ${LEGAL_EFFECTIVE_DATE}` },
  {
    type: 'paragraph',
    text: 'Chereka Chewata is run by the Chereka Chewata team. For support or privacy questions, message @cherekachewatabot.',
  },
  { type: 'heading', text: 'What stays on your device' },
  {
    type: 'paragraph',
    text: 'You do not need an account. Player names, settings, and recent card history stay on your device. Secret words, roles, votes, and typed answers stay in the current game and are not uploaded.',
  },
  { type: 'heading', text: 'Device ID' },
  {
    type: 'paragraph',
    text: 'When this device first sends data to us, the app creates a random support ID and keeps it on the device. We use that ID to connect uploads from the same installation. It is not your name, but it can still link activity from that installation over time.',
  },
  {
    type: 'paragraph',
    text: 'You can see the support ID on this page after the device has sent data.',
  },
  { type: 'heading', text: 'Optional analytics' },
  {
    type: 'paragraph',
    text: 'Analytics are optional. If you allow them, we may collect:',
  },
  {
    type: 'bullets',
    items: [
      'how the app and games are used, such as opens, games played, playtime, and offline downloads',
      'basic device and app details, such as device type, browser, app version, and language',
      'crash reports',
    ],
  },
  {
    type: 'paragraph',
    text: 'You can turn analytics off in Settings. Analytics are not meant to include player names, secret words, roles, votes, or typed answers.',
  },
  { type: 'heading', text: 'Information you choose to send' },
  {
    type: 'paragraph',
    text: 'If you send feedback, report a card, or rate a game, we keep what you submit so we can review it. These messages can be sent even if analytics are off.',
  },
  {
    type: 'bullets',
    items: [
      'Feedback can include your message and an optional email or phone number.',
      'A card report includes the game, the card, the reason, and any comment you add.',
      'A rating includes the game and the score.',
    ],
  },
  { type: 'paragraph', text: 'If you leave a contact, we keep it so we can reply.' },
  {
    type: 'paragraph',
    text: 'If you message us on Telegram, we keep the message and the Telegram details needed to read and reply.',
  },
  { type: 'heading', text: 'Abuse protection' },
  {
    type: 'paragraph',
    text: 'We use the support ID and a scrambled form of the internet address to limit spam and abuse.',
  },
  { type: 'heading', text: 'Service providers' },
  {
    type: 'paragraph',
    text: 'We use Vercel to host the app, Supabase to store beta records, and Telegram if you choose to contact us there.',
  },
  { type: 'heading', text: 'How long we keep data' },
  { type: 'paragraph', text: 'We delete or clear records on this schedule:' },
  {
    type: 'bullets',
    items: [
      'usage records and crash reports after 90 days',
      'optional contact details after 90 days, or sooner if the request is closed',
      'feedback, card reports, ratings, play records, and Telegram messages after 24 months',
      'unused support IDs after 24 months of inactivity, once related records are gone',
    ],
  },
  {
    type: 'paragraph',
    text: 'Our service providers may keep their own logs for their services.',
  },
  { type: 'heading', text: 'Deletion' },
  {
    type: 'paragraph',
    text: 'To ask us to delete your data, message @cherekachewatabot. Include your support ID, the contact you left, or your Telegram username.',
  },
  {
    type: 'paragraph',
    text: 'Clearing data on the device removes local names, settings, and history. It does not by itself delete records already sent to us.',
  },
  { type: 'heading', text: 'Changes' },
  {
    type: 'paragraph',
    text: 'If we update this policy, we will change the effective date on this page.',
  },
];

export const termsOfService: LegalBlock[] = [
  { type: 'paragraph', text: `Effective date: ${LEGAL_EFFECTIVE_DATE}` },
  {
    type: 'paragraph',
    text: 'These terms apply to the Chereka Chewata beta, run by the Chereka Chewata team.',
  },
  { type: 'heading', text: 'Using the app' },
  {
    type: 'paragraph',
    text: 'You may use Chereka Chewata for ordinary social gatherings, family events, and parties, on a device you control. You may install the web app and download the optional offline packages for that use.',
  },
  { type: 'heading', text: 'Acceptable use' },
  { type: 'paragraph', text: 'You may not:' },
  {
    type: 'bullets',
    items: [
      'copy, sell, or redistribute the app, cards, artwork, or audio except as allowed by the licenses in Legal Notices',
      'interfere with the service, its security, or other people’s use of the beta',
      'send unlawful, abusive, or infringing material through feedback, reports, ratings, or Telegram',
      'share other people’s secrets or private details without permission',
    ],
  },
  { type: 'heading', text: 'Intellectual property' },
  {
    type: 'paragraph',
    text: 'Chereka Chewata, including its name, branding, and original materials, is provided by the Chereka Chewata team. Third-party software, fonts, and sourced quiz material remain under their own licenses. Those licenses are listed in Legal Notices.',
  },
  {
    type: 'paragraph',
    text: 'You may not use the branding or present the app as your own product.',
  },
  { type: 'heading', text: 'Feedback' },
  {
    type: 'paragraph',
    text: 'If you send feedback, a report, a rating, or a Telegram message, you confirm that you have the right to send it. You allow the Chereka Chewata team to use it to run and improve the beta.',
  },
  { type: 'heading', text: 'Beta service' },
  {
    type: 'paragraph',
    text: 'This is a beta. Features and availability may change. The service may be interrupted, and offline web play depends on files saved by your browser.',
  },
  {
    type: 'paragraph',
    text: 'The beta is provided as available. To the extent allowed by law, the Chereka Chewata team is not liable for indirect loss from use of the beta.',
  },
  { type: 'heading', text: 'Changes' },
  {
    type: 'paragraph',
    text: 'If we update these terms, we will change the effective date on this page.',
  },
  { type: 'heading', text: 'Contact' },
  { type: 'paragraph', text: 'Message @cherekachewatabot.' },
];

export const legalNotices: LegalBlock[] = [
  {
    type: 'paragraph',
    text: 'Chereka Chewata uses third-party material under these licenses:',
  },
  {
    type: 'bullets',
    items: [
      'Expo and related open-source software, including MIT-licensed components where applicable',
      'Bricolage Grotesque, Knewave, Noto Sans Ethiopic, and Space Mono, under the SIL Open Font License 1.1',
      'three quiz items sourced from the UNESCO World Heritage Centre, marked CC-BY-SA IGO 3.0',
    ],
  },
  { type: 'paragraph', text: 'Familiar party-game names in the app are labels for play.' },
];
