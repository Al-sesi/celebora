import type { IconName } from "@/components/ui/Icon";

export type LandingFeature = { icon: IconName; title: string; body: string };
export type LandingFaq = { question: string; answer: string };
export type LandingLink = { slug: string; label: string };

export type SeoLanding = {
  slug: string;
  navLabel: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  intro: string;
  image: string;
  imageAlt: string;
  createHref: string;
  problemTitle: string;
  problemBody: string;
  problemPoints: string[];
  featuresTitle: string;
  featuresIntro: string;
  features: LandingFeature[];
  templatesTitle: string;
  templatesIntro: string;
  templateSlugs: string[];
  demo: { templateSlug: string; label: string; body: string };
  benefitsTitle: string;
  benefits: { title: string; body: string }[];
  faqs: LandingFaq[];
  related: string[];
  cta: { title: string; body: string };
};

export const SEO_LANDINGS: SeoLanding[] = [
  {
    slug: "wedding-website",
    navLabel: "Wedding websites",
    metaTitle: "Wedding Website Builder — Create Your Wedding Website",
    metaDescription:
      "Create a beautiful wedding website with your love story, ceremony and reception details, RSVP and a shared guest gallery. Publish in minutes and share one link.",
    eyebrow: "Wedding websites",
    h1: "A wedding website that feels as considered as your day.",
    intro:
      "Celebora gives you a wedding website you can build yourself — your story, your ceremony and reception, a countdown to the day, RSVP and a guest photo gallery — all behind one elegant link you can send on WhatsApp or print on your invitation.",
    image: "/images/4257aa31c45cb72d.webp",
    imageAlt: "A joyful bride and groom laughing with guests at an elegant candlelit wedding celebration",
    createHref: "/create?occasion=weddings",
    problemTitle: "Wedding details scatter across chats, calls and paper inserts",
    problemBody:
      "Guests need directions, times, dress codes and a way to reply. Between WhatsApp groups, printed invitations and separate messages for the reception, details get lost and you end up answering the same questions all week.",
    problemPoints: [
      "Different times and venues for the white wedding, traditional ceremony and reception",
      "Guests asking for directions, dress code and whether they can bring someone",
      "No single place to show your story and the photographs that matter",
      "Photos taken by friends stay buried in different phones after the day",
    ],
    featuresTitle: "Everything a wedding guest needs, in one place",
    featuresIntro:
      "Every wedding website on Celebora is built from the same real tools — customise each section and hide the ones you do not need.",
    features: [
      {
        icon: "heart",
        title: "Your story and your people",
        body: "Add your names, your story, and the people standing beside you. Colours, fonts and photographs are yours to change whenever you like.",
      },
      {
        icon: "calendar",
        title: "Multiple events",
        body: "List the introduction, traditional wedding, white wedding and reception separately — each with its own date, time, venue, address and dress code.",
      },
      {
        icon: "mail",
        title: "RSVP built in",
        body: "Guests confirm attendance, say how many are coming and leave a message. Replies land in your dashboard so you can plan seating and catering with real numbers.",
      },
      {
        icon: "camera",
        title: "Shared guest gallery",
        body: "Guests add the photos they take to the gallery, with guest uploads waiting for your approval before anyone else sees them.",
      },
      {
        icon: "link",
        title: "One link and a QR code",
        body: "Share your website on WhatsApp, in a group chat, by email or as a QR code on printed invitations.",
      },
      {
        icon: "lock",
        title: "Privacy when you need it",
        body: "Keep your website open to anyone with the link or protect it with a password. You can also switch off search engine listing at any time.",
      },
    ],
    templatesTitle: "Wedding designs to start from",
    templatesIntro:
      "Choose a design, then make it entirely your own. Every design works on phones first — where your guests will open it.",
    templateSlugs: ["aurelia", "rosalie", "monarch", "celeste"],
    demo: {
      templateSlug: "aurelia",
      label: "Preview the Aurelia wedding design",
      body: "See how a real wedding website looks with the story, schedule, gallery and RSVP in place.",
    },
    benefitsTitle: "Why couples choose a Celebora wedding website",
    benefits: [
      { title: "Live in an evening, not a weekend", body: "Pick a design, fill in your details, proofread on your phone and publish." },
      { title: "No code and no separate domain to buy", body: "Your website lives at a clean link you choose, and guests simply tap it." },
      { title: "A keepsake after the day", body: "The website stays online for the hosting period in your package as a place to return to." },
    ],
    faqs: [
      {
        question: "How do I create a wedding website with Celebora?",
        answer:
          "Choose the wedding occasion, pick a template such as Aurelia or Rosalie, and fill in your names, story, event schedule and venue details. When your package is active you publish the website and share the link.",
      },
      {
        question: "Can guests RSVP through the wedding website?",
        answer:
          "Yes. The RSVP section lets guests confirm attendance, indicate how many people are coming and leave you a message. You can see every reply in your dashboard and close RSVPs once the deadline passes.",
      },
      {
        question: "Can I list a traditional wedding and a white wedding separately?",
        answer:
          "Yes. You can add as many events as your package allows, each with its own date, start and end time, venue, address, dress code and short description.",
      },
      {
        question: "Do guests need an app to view it?",
        answer:
          "No. Your wedding website opens in any phone browser from a single link. Guests do not install anything or create an account to view it, RSVP or upload photos.",
      },
      {
        question: "Can I keep my wedding website private?",
        answer:
          "Yes. You can password-protect the whole website, make the gallery private, and turn off search engine listing so it is only reachable by people you share it with.",
      },
    ],
    related: ["online-wedding-invitations", "digital-event-invitations", "event-photo-sharing"],
    cta: {
      title: "Your wedding deserves a home on the internet.",
      body: "Start with your details, choose a design and see your wedding website come together before the day.",
    },
  },
  {
    slug: "birthday-website",
    navLabel: "Birthday websites",
    metaTitle: "Birthday Website — Create an Online Birthday Invitation",
    metaDescription:
      "Create a birthday website for any milestone: share the party details, let guests RSVP and collect birthday messages and photos in one joyful link.",
    eyebrow: "Birthday websites",
    h1: "Turn a birthday invitation into a website your friends will love.",
    intro:
      "Whether it is a first birthday, a sweet sixteen or a 40th, a Celebora birthday website carries the invitation, the story of the celebration, RSVP and a photo wall — all in one link that looks wonderful on a phone.",
    image: "/images/1e2bca49e659b935.webp",
    imageAlt: "A smiling woman celebrating her birthday surrounded by pastel balloons and soft decorations",
    createHref: "/create?occasion=birthdays",
    problemTitle: "A birthday invite in a group chat gets buried by morning",
    problemBody:
      "A flyer is easy to miss and hard to reply to. By the day of the party you are chasing confirmations, repeating the address and trying to collect the photos everyone took.",
    problemPoints: [
      "Guests forget the time, venue or dress code from a screenshot",
      "No easy way to know who is coming, especially for a seated dinner",
      "Friends want to leave birthday wishes, not just drop a thumbs-up",
      "Party photos stay scattered across phones and stories",
    ],
    featuresTitle: "Built for parties and the people who throw them",
    featuresIntro:
      "Start from a playful birthday design, add your own photographs and let the website do the organising.",
    features: [
      {
        icon: "sparkle",
        title: "An invitation that moves",
        body: "Your party details sit at the top with a countdown to the celebration, so guests immediately know the what, when and where.",
      },
      {
        icon: "star",
        title: "Milestone-ready content",
        body: "Add the guest of honour's name, age, a birthday message and photos from across the years — first birthday through to 50th and beyond.",
      },
      {
        icon: "mail",
        title: "RSVP with headcounts",
        body: "Guests reply with attendance, party size and a note. Extra guests can be allowed or switched off for seated events.",
      },
      {
        icon: "camera",
        title: "A shared photo wall",
        body: "Guests upload pictures from the party and your gallery grows with the night. You approve guest uploads before they appear.",
      },
      {
        icon: "qr",
        title: "Share it your way",
        body: "Send the link in a group chat, attach a QR code to the cake table or print it on the invitation.",
      },
      {
        icon: "lock",
        title: "Your level of privacy",
        body: "Open for everyone with the link, password-protected for invited guests, or hidden from search engines — you decide.",
      },
    ],
    templatesTitle: "Birthday designs with personality",
    templatesIntro: "Bright and playful or grown-up and golden — pick a starting point and make it yours.",
    templateSlugs: ["fete", "zuri", "soleil", "lumen"],
    demo: {
      templateSlug: "fete",
      label: "Preview the Fête birthday design",
      body: "A playful, bright design with an invitation RSVP and a lively photo gallery — see it in action.",
    },
    benefitsTitle: "Less chasing, more celebrating",
    benefits: [
      { title: "One link answers every question", body: "Time, venue, dress code, gifts and RSVP are all in one place your guests can find again." },
      { title: "Works for every age", body: "Use it for a child's first birthday, a sweet sixteen, a surprise 30th or a black-tie 60th." },
      { title: "Memories stay together", body: "Messages and photos from the day are saved with the website instead of disappearing in a chat." },
    ],
    faqs: [
      {
        question: "How do I create an online birthday invitation?",
        answer:
          "Choose the birthday occasion on Celebora, pick a design, add the guest of honour's name, date, venue and any message, then publish and share your link with guests.",
      },
      {
        question: "Can I create a website for a surprise birthday?",
        answer:
          "Yes. Password-protect the website and share the password only with invited guests so the details stay away from anyone who should not see them yet.",
      },
      {
        question: "Can guests send birthday wishes through the website?",
        answer:
          "Yes. Guests can RSVP with a message, and the gallery invitation lets them share photos from the celebration once you have enabled guest uploads.",
      },
      {
        question: "Is a birthday website only for big parties?",
        answer:
          "Not at all. It works just as well for a small dinner with twelve people as for a large hall — hide any sections you do not need.",
      },
    ],
    related: ["digital-event-invitations", "event-photo-sharing", "celebration-website-builder"],
    cta: {
      title: "Give the birthday person a page of their own.",
      body: "Create a birthday website in minutes and send one link that does the inviting for you.",
    },
  },
  {
    slug: "graduation-website",
    navLabel: "Graduation websites",
    metaTitle: "Graduation Website — Create a Graduation Announcement Page",
    metaDescription:
      "Announce a graduation with a personalised website: share the ceremony details, your achievements and course, and collect messages and photos from family and friends.",
    eyebrow: "Graduation websites",
    h1: "Announce your graduation with a page worth sharing.",
    intro:
      "A Celebora graduation website tells the whole story of the achievement — the course, the institution, the ceremony and the people who supported you — and gives family and friends one link to celebrate with you.",
    image: "/images/b22d9126b1e88529.webp",
    imageAlt: "A graduate throwing a cap in the air at a campus celebration in warm afternoon light",
    createHref: "/create?occasion=graduation",
    problemTitle: "Announcing a graduation takes more than one message",
    problemBody:
      "Family members live in different cities and time zones. A simple status update does not explain when the ceremony is, how to attend or where to send congratulations — and there is no obvious place to gather the messages and pictures.",
    problemPoints: [
      "Ceremony date, time and venue need to reach relatives quickly",
      "Your course, institution and achievements deserve more than one line",
      "Family and friends want to send congratulations you can keep",
      "Photos from the day come from many different people",
    ],
    featuresTitle: "Made for milestones and the people who cheered you on",
    featuresIntro:
      "Use a graduation design and fill it with the details that make the achievement personal.",
    features: [
      {
        icon: "star",
        title: "Achievements and course details",
        body: "Show your institution, course, honours and a list of achievements alongside your own message to family and friends.",
      },
      {
        icon: "calendar",
        title: "Ceremony and celebration events",
        body: "Add the convocation, a family dinner or a party — each with its own date, time, venue and address.",
      },
      {
        icon: "quote",
        title: "Messages you can keep",
        body: "Guests leave congratulatory messages on the website, and you choose which ones appear in the public messages section.",
      },
      {
        icon: "camera",
        title: "Photos from every angle",
        body: "Upload your own photos and let family add theirs. Guest uploads wait for your approval before they show up.",
      },
      {
        icon: "download",
        title: "Downloadable keepsakes",
        body: "Keep the photos and messages forever — downloads are available when you allow them in your privacy settings.",
      },
      {
        icon: "link",
        title: "Easy to share with relatives",
        body: "One link works for the WhatsApp family group, an email to grandparents and a QR code on the celebration card.",
      },
    ],
    templatesTitle: "Graduation designs that feel proud, not childish",
    templatesIntro: "Classic, academic and editorial designs that suit a convocation or a family dinner.",
    templateSlugs: ["laurel", "heirloom", "lumen", "verve"],
    demo: {
      templateSlug: "laurel",
      label: "Preview the Laurel graduation design",
      body: "See how your course, achievements and celebration schedule look in a classic academic style.",
    },
    benefitsTitle: "A graduation page with substance",
    benefits: [
      { title: "For the announcement and the after-party", body: "Share the ceremony details and the family celebration from the same website." },
      { title: "A record of the work", body: "Your course and achievements are presented properly, not squeezed into a caption." },
      { title: "A thank-you that lasts", body: "The messages from family stay with the website long after the caps are thrown." },
    ],
    faqs: [
      {
        question: "What should a graduation announcement website include?",
        answer:
          "Usually the graduate's name, institution, course and any honours, the ceremony date and venue, details of any family celebration, a short message and a way for guests to leave congratulations.",
      },
      {
        question: "Can family leave messages on the website?",
        answer:
          "Yes. Guests can send messages through the website, and you can also collect RSVPs for a graduation dinner or party in the same place.",
      },
      {
        question: "Can I use it for a secondary school or university graduation?",
        answer:
          "Yes. It suits secondary school results, university convocations, postgraduate degrees and professional certifications alike.",
      },
      {
        question: "Is the website suitable to send to older relatives?",
        answer:
          "Yes. Every page is designed to be clear and easy to read on a phone, with no app to install and no account needed to view it.",
      },
    ],
    related: ["digital-event-invitations", "event-photo-sharing", "celebration-website-builder"],
    cta: {
      title: "You earned the milestone. Give it a page.",
      body: "Create a graduation website, add your details and send the link to everyone who helped you get here.",
    },
  },
  {
    slug: "naming-ceremony-website",
    navLabel: "Naming ceremony websites",
    metaTitle: "Naming Ceremony Website — Create a Naming Ceremony Invitation",
    metaDescription:
      "Create a tender naming ceremony or baby dedication website: share the baby's name, the date and venue, let family RSVP and gather photos and blessings in one link.",
    eyebrow: "Naming ceremonies",
    h1: "Welcome a new name with an invitation the whole family can share.",
    intro:
      "A naming ceremony is about family. A Celebora naming ceremony website introduces the baby, shares the date and venue, lets relatives RSVP and keeps the blessing messages and first photographs together in one gentle, beautiful place.",
    image: "/images/cbcb30e65006c39e.webp",
    imageAlt: "A family gathered in soft warm light for a baby naming ceremony with elegant draping and flowers",
    createHref: "/create?occasion=naming-ceremony",
    problemTitle: "New baby news travels fast — the details travel poorly",
    problemBody:
      "One message announces the ceremony, another shares the venue, and relatives across the country ask for the time again. Between them, the beautiful photographs and heartfelt messages from the day are lost in different chat threads.",
    problemPoints: [
      "Every relative asks the same questions about time, place and dress",
      "The baby's name and its meaning deserve a place of honour",
      "Family who cannot travel still want to send a blessing or a gift",
      "First photos are shared in chats and never collected in one album",
    ],
    featuresTitle: "Gentle, simple and made for family",
    featuresIntro: "Start from a soft, tender design and add only what your family needs.",
    features: [
      {
        icon: "heart",
        title: "The baby's name, front and centre",
        body: "Show the baby's name, parents' names and a short message or family welcome on a design that feels calm and warm.",
      },
      {
        icon: "calendar",
        title: "Ceremony details",
        body: "Share the date, time, venue and address, with remarks on dress or colours for the family.",
      },
      {
        icon: "mail",
        title: "RSVP for family and friends",
        body: "Know who is coming and how many seats are needed, with replies collected neatly in your dashboard.",
      },
      {
        icon: "camera",
        title: "First photographs together",
        body: "Upload photos from the ceremony yourself, or allow trusted guests to contribute and approve their uploads.",
      },
      {
        icon: "gift",
        title: "Gift and thank-you notes",
        body: "Add a gentle note about gifts or registry preferences, and a thank-you message after the ceremony.",
      },
      {
        icon: "lock",
        title: "Private by design",
        body: "Password-protect the website so only invited family can open it, and keep it out of search engines.",
      },
    ],
    templatesTitle: "Soft designs for a tender occasion",
    templatesIntro: "Floral, neutral and heritage-inspired designs that suit a naming ceremony or baby dedication.",
    templateSlugs: ["rosalie", "adaeze", "lumen", "heirloom"],
    demo: {
      templateSlug: "rosalie",
      label: "Preview the Rosalie naming ceremony design",
      body: "See how a baby's name, the ceremony details and a message of welcome come together.",
    },
    benefitsTitle: "A keepsake from the very first days",
    benefits: [
      { title: "Share the news with everyone far and wide", body: "One link reaches family in every city without a dozen separate calls." },
      { title: "A gentle place for blessings", body: "Messages from grandparents and friends stay with the website for years to come." },
      { title: "Private if you prefer", body: "It is your family's news — protect it with a password and keep it out of search results." },
    ],
    faqs: [
      {
        question: "How do I create a naming ceremony invitation website?",
        answer:
          "Choose the naming ceremony occasion on Celebora, pick a soft design such as Rosalie or Lumen, add the baby's name, the ceremony date and venue, and publish when you are ready to share.",
      },
      {
        question: "Can I use it for a baby dedication or christening?",
        answer:
          "Yes. The same website suits naming ceremonies, baby dedications, christenings and aqiqah — change the wording and sections to match your tradition.",
      },
      {
        question: "Can family RSVP and send messages?",
        answer:
          "Yes. Guests can confirm attendance and leave a note, and you can choose which messages appear on the website.",
      },
      {
        question: "Is it safe to put photos of a baby online?",
        answer:
          "You stay in control. Password-protect the website and its gallery, keep guest uploads switched off if you prefer, and turn off search engine listing so the page is not pulled into search results.",
      },
    ],
    related: ["digital-event-invitations", "event-photo-sharing", "celebration-website-builder"],
    cta: {
      title: "A new name deserves a warm welcome.",
      body: "Create a naming ceremony website today and give your family one place to gather around the newest member.",
    },
  },
  {
    slug: "event-website",
    navLabel: "Event websites",
    metaTitle: "Event Website Builder — Conferences, Galas & Corporate Events",
    metaDescription:
      "Create a professional event website with schedules, speakers, sponsors, RSVP and a photo gallery. Perfect for conferences, launches, award nights and corporate galas.",
    eyebrow: "Event websites",
    h1: "An event website that makes your gathering feel official.",
    intro:
      "For conferences, company launches, award nights and corporate galas, Celebora gives you a polished single-page website with the schedule, speakers, sponsors and venue — plus RSVP so you know who is coming before the doors open.",
    image: "/images/61738ca671668f34.webp",
    imageAlt: "A refined corporate gala interior with elegant table settings and warm ambient lighting",
    createHref: "/create?occasion=corporate",
    problemTitle: "Event pages often live on flyers and forms that do not match",
    problemBody:
      "Your invitation says one thing, the registration form says another, and the agenda is a PDF nobody opens on their phone. Attendees need one trustworthy page with the programme and a simple way to respond.",
    problemPoints: [
      "A multi-part programme is hard to follow in a single flyer",
      "Speaker bios and sponsor logos are scattered across attachments",
      "Guests reply by message and you track attendance in a spreadsheet",
      "There is no elegant place to show the event highlights afterwards",
    ],
    featuresTitle: "The sections a professional event needs",
    featuresIntro:
      "Every event website is assembled from real, editable sections — reorder them, rename them or hide what you do not need.",
    features: [
      {
        icon: "list",
        title: "Structured event schedule",
        body: "Add each session, dinner or reception with its own date, time range, venue, address and description.",
      },
      {
        icon: "users",
        title: "Speakers and sponsors",
        body: "Give speakers a profile with their role and bio, and credit sponsors and partners by name.",
      },
      {
        icon: "mail",
        title: "Guest registration via RSVP",
        body: "Attendees confirm attendance and party size in seconds. Responses are listed in your dashboard ready for badges or seating.",
      },
      {
        icon: "image",
        title: "Branded design control",
        body: "Set colours and fonts to match your brand, add your logo through photographs and choose a template that fits the tone.",
      },
      {
        icon: "qr",
        title: "Links and QR codes for check-in",
        body: "Send your event link by email or chat and print QR codes for invitations, roll-up banners and badges.",
      },
      {
        icon: "chart",
        title: "See how many are responding",
        body: "Track visits and RSVP numbers from your dashboard as the date approaches.",
      },
    ],
    templatesTitle: "Designs for every kind of gathering",
    templatesIntro: "Structured and refined, or bold and editorial — start with a template that suits the room.",
    templateSlugs: ["meridian", "verve", "lumen", "heirloom"],
    demo: {
      templateSlug: "meridian",
      label: "Preview the Meridian corporate event design",
      body: "A polished design with agenda, speaker profiles and registration built for professional events.",
    },
    benefitsTitle: "One page, every attendee informed",
    benefits: [
      { title: "Looks professional on any phone", body: "Attendees open a clean, fast website instead of an attachment that breaks on mobile." },
      { title: "Responses you can act on", body: "RSVP counts help you plan seating, catering and materials." },
      { title: "Useful after the event", body: "Add photos afterwards and keep the page as a record of the day." },
    ],
    faqs: [
      {
        question: "What kinds of events suit a Celebora website?",
        answer:
          "Conferences, company and product launches, award nights, corporate galas, seminars, appreciation dinners and networking events all work well with the event website sections.",
      },
      {
        question: "Can I list several sessions in the programme?",
        answer:
          "Yes. Each event entry has its own date, start and end time, venue, address, description and dress code, so a multi-part programme stays easy to read.",
      },
      {
        question: "Can attendees register through the website?",
        answer:
          "Yes. The RSVP section collects attendance, party size and a message from each attendee, and you can see all responses in your dashboard.",
      },
      {
        question: "Can I match the website to our brand colours?",
        answer:
          "Yes. Colour settings, fonts and photographs can all be adjusted in the editor so the website sits comfortably alongside your brand.",
      },
    ],
    related: ["digital-event-invitations", "event-photo-sharing", "celebration-website-builder"],
    cta: {
      title: "Give your next event a proper home online.",
      body: "Build the page, publish the link and let the website handle the details.",
    },
  },
  {
    slug: "digital-event-invitations",
    navLabel: "Digital event invitations",
    metaTitle: "Digital Event Invitations — Send an Invitation Link That Works",
    metaDescription:
      "Create digital event invitations that open beautifully on any phone: event details, countdown, RSVP and directions in one link you can send on WhatsApp or email.",
    eyebrow: "Digital invitations",
    h1: "Digital invitations that do more than a flyer ever could.",
    intro:
      "A Celebora invitation is a living page, not a flat image. Guests tap your link and immediately see the event, the countdown, the venue and a button to RSVP — and you see who is coming, all without printing a thing.",
    image: "/images/cb16bf215c1e1f00.webp",
    imageAlt: "A close-up of wedding rings resting on an invitation card with soft florals",
    createHref: "/create",
    problemTitle: "Flyers look nice but cannot collect replies",
    problemBody:
      "You send a flyer to two hundred contacts and then spend days asking who saw it, who is coming and who is bringing someone. The image is forgotten, the details are unclear, and your reply list is a pile of screenshots.",
    problemPoints: [
      "A poster cannot show a live countdown or capture a reply",
      "Guests cannot ask a question or confirm who else is coming",
      "Details change and the old image is still floating around",
      "Sharing on WhatsApp compresses the design until it looks rough",
    ],
    featuresTitle: "What a digital invitation on Celebora includes",
    featuresIntro:
      "Every invitation is a real event website — edit the details once and the link everyone has is always up to date.",
    features: [
      {
        icon: "phone",
        title: "Made for the phone first",
        body: "Most invitations are opened in a chat app on a phone. Every design is laid out to look beautiful on that small screen.",
      },
      {
        icon: "clock",
        title: "Countdown and schedule",
        body: "A countdown builds anticipation, and a clear schedule shows every part of the celebration with its time and venue.",
      },
      {
        icon: "mail",
        title: "One-tap RSVP",
        body: "Guests reply with attendance, party size and a message. No forms to download, no account to create.",
      },
      {
        icon: "link",
        title: "Shareable anywhere",
        body: "WhatsApp, email, SMS, social messages or a QR code — one link works everywhere and previews nicely in chats.",
      },
      {
        icon: "palette",
        title: "Your colours, your photographs",
        body: "Choose from designs like Fête, Rosalie, Zuri or Adaeze and adjust colours, fonts and photos to suit the event.",
      },
      {
        icon: "lock",
        title: "Invitation-only when it matters",
        body: "Add a password to keep an intimate celebration to invited guests only, and hide the page from search engines.",
      },
    ],
    templatesTitle: "Invitation designs for every celebration",
    templatesIntro: "From playful birthdays to formal ceremonies and traditional celebrations.",
    templateSlugs: ["fete", "rosalie", "adaeze", "monarch"],
    demo: {
      templateSlug: "fete",
      label: "Preview a live digital invitation",
      body: "Open a full invitation website and try the RSVP flow for yourself.",
    },
    benefitsTitle: "Why guests respond better to an invitation link",
    benefits: [
      { title: "Everything in context", body: "The who, when, where and how — followed immediately by a way to reply." },
      { title: "Always current", body: "Changed the venue or time? Edit the website and the shared link reflects it right away." },
      { title: "No printing, no delivery", body: "Send it the moment plans are ready, even a few days before the event." },
    ],
    faqs: [
      {
        question: "What is a digital event invitation?",
        answer:
          "It is an online invitation page sent as a link. Much like a printed invitation, it announces the event, but it can also show a countdown, map links, changing details and an RSVP form.",
      },
      {
        question: "How do I send digital invitations to my guests?",
        answer:
          "Publish your website on Celebora, copy your unique link and share it by WhatsApp, email or text. You can also generate a QR code to include on printed cards or posters.",
      },
      {
        question: "Can I see who has replied?",
        answer:
          "Yes. Every RSVP is listed in your dashboard with the guest's name, attendance, party size and message, so you know exactly who to expect.",
      },
      {
        question: "Do guests need to install anything?",
        answer:
          "No. The invitation opens in any phone or computer browser. Nothing needs to be downloaded or installed.",
      },
      {
        question: "Can I password-protect a digital invitation?",
        answer:
          "Yes. Set a website password in the editor and share it alongside the link so only invited guests can open the invitation.",
      },
    ],
    related: ["online-wedding-invitations", "birthday-website", "event-photo-sharing"],
    cta: {
      title: "Ready to send an invitation people actually reply to?",
      body: "Create your invitation website, personalise it and share the link in minutes.",
    },
  },
  {
    slug: "online-wedding-invitations",
    navLabel: "Online wedding invitations",
    metaTitle: "Online Wedding Invitations — Digital Wedding Invitation Cards",
    metaDescription:
      "Send online wedding invitations guests will remember: a romantic invitation website with your love story, ceremony and reception details, RSVP and a QR code.",
    eyebrow: "Online wedding invitations",
    h1: "Online wedding invitations with the grace of a printed suite.",
    intro:
      "Send your guests a wedding invitation that opens like a beautiful card and keeps working after they read it — with directions, a schedule for every ceremony, RSVP and a place to share photos from the day.",
    image: "/images/76e24a068c617613.webp",
    imageAlt: "A bride and groom sharing their first dance under warm string lights with guests watching",
    createHref: "/create?occasion=weddings",
    problemTitle: "Paper invitations cannot follow your guests home",
    problemBody:
      "Printing cards is costly, delivery takes days, and once a guest sets the card down they still need to find the venue, remember the dress code and send back their reply. Digital stationery should not lose the beauty of paper — it should add to it.",
    problemPoints: [
      "Cost and time of printing and delivering physical invitations",
      "Traditional, white and reception events each need their own details",
      "Guests lose the card and message you to ask for the address again",
      "RSVP cards get delayed or never make it back",
    ],
    featuresTitle: "The digital invitation suite, reimagined",
    featuresIntro:
      "Each part of a printed suite — the card, the schedule insert, the RSVP card and the directions — becomes a section of your wedding website.",
    features: [
      {
        icon: "sparkle",
        title: "A romantic first impression",
        body: "Choose from designs like Aurelia, Rosalie, Celeste or Monarch, with your names, date and a countdown to the day.",
      },
      {
        icon: "calendar",
        title: "An insert for every ceremony",
        body: "List the introduction ceremony, traditional and white weddings, and reception with separate times, venues and dress codes.",
      },
      {
        icon: "mail",
        title: "Your reply card, online",
        body: "Guests RSVP in seconds with attendance, number of guests and a personal note — replies are saved instantly in your dashboard.",
      },
      {
        icon: "globe",
        title: "Directions and venue details",
        body: "Each venue carries an address and an optional map link, so guests can navigate using the phone already in their hand.",
      },
      {
        icon: "qr",
        title: "QR codes for paper too",
        body: "Put a QR code on the few printed cards or the invitation box so even traditional guests are one scan away.",
      },
      {
        icon: "camera",
        title: "More than an invitation",
        body: "Your invitation grows into a full wedding website — story, gallery, guest photos and messages after the day.",
      },
    ],
    templatesTitle: "Romantic wedding invitation designs",
    templatesIntro: "Luxurious, floral, regal and celestial — each design is fully customisable.",
    templateSlugs: ["aurelia", "rosalie", "celeste", "monarch"],
    demo: {
      templateSlug: "celeste",
      label: "Preview the Celeste wedding design",
      body: "A midnight sky of stars, a crescent-arched portrait and graceful script — open the demo invitation.",
    },
    benefitsTitle: "Digital grace with practical heart",
    benefits: [
      { title: "Reach guests today", body: "Send the link as soon as your dates are confirmed, wherever your guests live." },
      { title: "Replies without stamps", body: "RSVP information arrives neatly instead of a stack of reply cards." },
      { title: "One place for every question", body: "Times, venues, dress codes, gifts and directions — answered at any hour." },
    ],
    faqs: [
      {
        question: "How do I create an online wedding invitation?",
        answer:
          "Pick a wedding design on Celebora, add your names, the date, your ceremonies and reception, then publish the invitation and share the link with your guests.",
      },
      {
        question: "Can my online invitation include a traditional ceremony and a white wedding?",
        answer:
          "Yes. You can add separate events for the introduction, traditional wedding, white wedding and reception, each with its own date, time, venue and dress code.",
      },
      {
        question: "Can online invitations replace printed ones?",
        answer:
          "Many couples send online invitations to everyone and keep printed cards only for a few special guests. You can also add a QR code to printed cards that opens your invitation.",
      },
      {
        question: "Can guests still RSVP like a reply card?",
        answer:
          "Yes. Guests confirm attendance, add how many are coming and leave you a message. You can close RSVPs whenever you are ready.",
      },
    ],
    related: ["wedding-website", "digital-event-invitations", "event-photo-sharing"],
    cta: {
      title: "Send an invitation worth keeping.",
      body: "Start your wedding invitation website today and share it with the people you love.",
    },
  },
  {
    slug: "digital-event-memory-book",
    navLabel: "Digital memory books",
    metaTitle: "Digital Event Memory Book — Preserve Celebration Memories",
    metaDescription:
      "Turn a celebration into a digital memory book: gather photos, videos and guest messages on one website you can revisit, download and share for years to come.",
    eyebrow: "Digital memory books",
    h1: "A digital memory book that keeps the day alive after the day ends.",
    intro:
      "The celebration passes quickly. A Celebora website becomes a digital memory book — your photographs, videos and the messages from the people who were there, gathered in one place you can open whenever you want to go back.",
    image: "/images/43f9358825768770.webp",
    imageAlt: "A couple dancing at their anniversary celebration while guests applaud in warm light",
    createHref: "/create",
    problemTitle: "After the event, the memories are everywhere and nowhere",
    problemBody:
      "Photos sit in three group chats, a cousin's phone and a memory card in a drawer. The messages on the card are read once, and the playlist fades. The day deserves a better ending than scattered files and disappearing stories.",
    problemPoints: [
      "Guest photos are scattered across phones and messaging apps",
      "Cards, voice notes and wishes are not collected anywhere",
      "Cloud folders are hard to share with family",
      "Social media posts disappear down the feed within a day",
    ],
    featuresTitle: "A living archive of the celebration",
    featuresIntro:
      "Everything you add stays organised on your website — and after the event date your website shifts into a memories experience.",
    features: [
      {
        icon: "camera",
        title: "Photos and videos in albums",
        body: "Organise images and videos into albums, keep some public and some private, and display them in an elegant gallery.",
      },
      {
        icon: "upload",
        title: "Guest uploads, approved by you",
        body: "Guests contribute the photos they took straight from their phones. Nothing appears publicly until you approve it.",
      },
      {
        icon: "message",
        title: "Messages from the people who were there",
        body: "RSVP notes and messages gathered before and during the event stay with the website as a record of everyone's words.",
      },
      {
        icon: "download",
        title: "Downloads for your family",
        body: "Download the photos and videos you want to keep. Turn downloads on or off for guests at any time.",
      },
      {
        icon: "infinity",
        title: "A memories experience after the day",
        body: "Once the event date has passed, the website welcomes visitors back to relive the highlights and the photographs.",
      },
      {
        icon: "lock",
        title: "Share it with the people who matter",
        body: "Keep the memory book open, password-protected or private-gallery only — the choice stays in your hands.",
      },
    ],
    templatesTitle: "Designs with the feel of a keepsake",
    templatesIntro: "Timeless typography and warm palettes make the website itself feel like the front cover of an album.",
    templateSlugs: ["heirloom", "lumen", "monarch", "rosalie"],
    demo: {
      templateSlug: "heirloom",
      label: "Preview the Heirloom keepsake design",
      body: "Classic serifs and aged paper textures — a design made for stories worth preserving.",
    },
    benefitsTitle: "Memories that stay where you can find them",
    benefits: [
      { title: "One link for the whole family", body: "Send it once; relatives can return to it any time." },
      { title: "Organised without effort", body: "Albums, guest contributions and messages are collected as the event happens." },
      { title: "Built from the start, not patched together", body: "Your event website itself becomes the memory book — no separate tool needed." },
    ],
    faqs: [
      {
        question: "What is a digital event memory book?",
        answer:
          "It is an online collection of the photographs, videos and messages from a celebration, arranged so you and your guests can revisit the day at any time.",
      },
      {
        question: "How do I collect photos from guests?",
        answer:
          "Enable guest uploads in your privacy settings. Guests receive an upload link or QR code, contribute their photos and videos, and you approve each contribution before it appears.",
      },
      {
        question: "Can I keep the memory book private?",
        answer:
          "Yes. You can put a password on the website, make the gallery private with its own password, or mark individual albums as private.",
      },
      {
        question: "Will the memory book still be available after the event?",
        answer:
          "Yes. Your website stays online for the hosting period included in your package, and after the event date it becomes a memories experience for returning visitors.",
      },
    ],
    related: ["event-photo-sharing", "wedding-website", "celebration-website-builder"],
    cta: {
      title: "Give the day a place to live on.",
      body: "Start a website today and let it grow into the memory book of the celebration.",
    },
  },
  {
    slug: "event-photo-sharing",
    navLabel: "Event photo sharing",
    metaTitle: "Event Photo Sharing — Collect Guest Photos in One Gallery",
    metaDescription:
      "Share event photos with guests and collect the pictures they take. One gallery link with guest uploads, album organisation, approvals and downloads.",
    eyebrow: "Event photo sharing",
    h1: "Every photo from the event, in one gallery everyone can share.",
    intro:
      "Ask guests to send their pictures and you will receive half of them — a week later. Celebora puts a shared gallery on your event website so guests upload the photos they take straight from their phones, and everyone can enjoy the collection in one place.",
    image: "/images/883324ab78646ab9.webp",
    imageAlt: "A joyful celebration moment with confetti and happy guests applauding",
    createHref: "/create",
    problemTitle: "The best photos of the day are on other people's phones",
    problemBody:
      "Your photographer captures the official moments. Your guests capture the laughter, the dance floor and the blurry, wonderful reality of the day — and those pictures rarely make it back to you in good quality.",
    problemPoints: [
      "Guests share photos in different chat groups that you cannot collect",
      "Compressed chat images lose the detail you wanted to keep",
      "There is no single gallery to send guests at the end of the night",
      "Friends hesitate to post photos publicly without knowing who sees them",
    ],
    featuresTitle: "A shared gallery designed for events",
    featuresIntro:
      "The gallery is part of your celebration website — guests reach it from the same link they used to RSVP.",
    features: [
      {
        icon: "upload",
        title: "Guest uploads by link or QR code",
        body: "Enable guest contributions and guests upload photos and videos straight from their phones — no app, no account.",
      },
      {
        icon: "shield",
        title: "You approve every contribution",
        body: "Guest uploads wait in your dashboard as pending until you approve or reject them, so the public gallery stays exactly as you want it.",
      },
      {
        icon: "layers",
        title: "Albums for every moment",
        body: "Keep the ceremony, the reception and the after-party in separate albums — public or private as you choose.",
      },
      {
        icon: "download",
        title: "Downloads on your terms",
        body: "Allow guests to download the memories or switch downloads off entirely from your privacy settings.",
      },
      {
        icon: "lock",
        title: "Private gallery option",
        body: "Lock the gallery behind its own password so photos are only visible to guests who have it.",
      },
      {
        icon: "qr",
        title: "Perfect for the tables",
        body: "Print your gallery QR code on table cards so guests can upload and browse from the reception itself.",
      },
    ],
    templatesTitle: "A gallery that belongs to a beautiful website",
    templatesIntro: "Guest photo sharing lives inside your event website — pick a design that suits the celebration.",
    templateSlugs: ["fete", "rosalie", "lumen", "zuri"],
    demo: {
      templateSlug: "rosalie",
      label: "Preview a website with a guest gallery",
      body: "See how the gallery and guest upload flow sit alongside the event details.",
    },
    benefitsTitle: "More photos, less chasing",
    benefits: [
      { title: "Guests contribute in seconds", body: "A QR code on the table or a link in the group chat is all it takes." },
      { title: "Full quality, not screenshots", body: "Uploads arrive as real files, not compressed chat images." },
      { title: "One gallery for everyone", body: "Share one link with everyone after the event instead of dozens of separate albums." },
    ],
    faqs: [
      {
        question: "How does event photo sharing work?",
        answer:
          "Enable guest uploads on your website, share the upload link or its QR code with guests, and they can add photos and videos from their phones. Each contribution waits for your approval before it appears in the gallery.",
      },
      {
        question: "Do guests need an account to upload photos?",
        answer:
          "No. Guests open the upload page from a link or QR code, choose their photos and send them. There is nothing to install or sign up for.",
      },
      {
        question: "Can I control which guest photos appear?",
        answer:
          "Yes. Guest uploads stay pending until you approve them from your dashboard, and you can reject anything that should not be shown.",
      },
      {
        question: "Can I make the gallery private?",
        answer:
          "Yes. You can protect the gallery with its own password and mark individual albums as private so they are only visible after the gallery is unlocked.",
      },
    ],
    related: ["digital-event-memory-book", "wedding-website", "birthday-website"],
    cta: {
      title: "Let every guest become part of the gallery.",
      body: "Create a celebration website with a shared gallery and collect the day from every angle.",
    },
  },
  {
    slug: "celebration-website-builder",
    navLabel: "Celebration website builder",
    metaTitle: "Celebration Website Builder — Build a Website for Any Occasion",
    metaDescription:
      "Celebora is a celebration website builder for weddings, birthdays, naming ceremonies, graduations and events. Pick a design, personalise it, publish and share one link.",
    eyebrow: "Celebration website builder",
    h1: "The website builder made for celebrations, not for coders.",
    intro:
      "Celebora is a website builder designed around one thing: helping you celebrate well. Choose a design that suits your occasion, personalise the words, photographs and colours, then publish a website with invitations, RSVP, schedules and galleries — without touching a line of code.",
    image: "/images/d5a86c58354f09f8.webp",
    imageAlt: "A beautifully styled celebration table with candles, florals and guests talking warmly",
    createHref: "/create",
    problemTitle: "Generic website tools were never built for a celebration",
    problemBody:
      "Page builders give you a blank canvas and leave you to design an invitation, build a form and figure out photo sharing. That is hours of work for something that should take an afternoon of joy.",
    problemPoints: [
      "Blank-canvas builders require design decisions you do not want to make",
      "RSVPs, galleries and schedules need separate tools and subscriptions",
      "Generic templates do not understand ceremonies, venues or guests",
      "Mobile layouts break when you try to customise them yourself",
    ],
    featuresTitle: "What makes Celebora different from a generic builder",
    featuresIntro:
      "Every part of the platform is built for the celebration you are planning.",
    features: [
      {
        icon: "layout",
        title: "Occasion-aware templates",
        body: "Choose from designs like Aurelia, Lumen, Adaeze, Fête, Laurel, Meridian and more — each crafted for specific kinds of celebrations.",
      },
      {
        icon: "edit",
        title: "A live editor with instant preview",
        body: "Change content, colours, fonts, photographs and sections while seeing exactly what your guests will see on their phones.",
      },
      {
        icon: "layers",
        title: "Sections that make sense for events",
        body: "Story, countdown, events, venue, dress code, gallery, RSVP, messages, achievements, speakers, sponsors, gifts and thank-you sections — reorder, rename or hide them.",
      },
      {
        icon: "mail",
        title: "RSVP and guest messages included",
        body: "Guest replies, headcounts and messages arrive in a dashboard you can check before the big day.",
      },
      {
        icon: "camera",
        title: "Gallery with guest uploads",
        body: "Display photos and videos, collect guest contributions with approval, and let guests download what they love.",
      },
      {
        icon: "qr",
        title: "Share links, QR codes and custom domains",
        body: "Every website gets its own shareable link and QR code, with custom domains available on eligible packages.",
      },
    ],
    templatesTitle: "Start from a design you love",
    templatesIntro: "Explore a selection of the templates included in the catalogue — browse them all to find the perfect fit.",
    templateSlugs: ["aurelia", "lumen", "fete", "meridian"],
    demo: {
      templateSlug: "aurelia",
      label: "Open a live celebration website",
      body: "See a complete celebration website end to end, then start yours from the same design.",
    },
    benefitsTitle: "Built for real celebrations, end to end",
    benefits: [
      { title: "One place for invitations and memories", body: "Everything from the first invite to the final photo lives on one website." },
      { title: "Beautiful on every screen", body: "Designed mobile-first, because that is where your guests will open it." },
      { title: "A clear dashboard for hosts", body: "Track visits, manage RSVPs, approve guest photos and organise albums from one place." },
    ],
    faqs: [
      {
        question: "What is Celebora?",
        answer:
          "Celebora is a celebration website builder. It helps you create a personalised website for a wedding, birthday, naming ceremony, graduation, corporate event and other occasions, complete with invitations, RSVP, schedules and photo galleries.",
      },
      {
        question: "Which occasions can I build a website for?",
        answer:
          "Weddings, engagements, traditional ceremonies, birthdays, naming ceremonies, baby dedications, graduations, anniversaries, corporate events, conferences, memorials and more — see the Occasions page for the full list.",
      },
      {
        question: "Do I need technical skills to use Celebora?",
        answer:
          "No. You choose a template and fill in your details in an editor that previews every change as you make it. Publishing is a single step once your package is active.",
      },
      {
        question: "How much does a celebration website cost?",
        answer:
          "Current packages, prices, hosting periods and storage allowances are always shown on the Pricing page — each package is a one-time payment and prices are displayed live.",
      },
      {
        question: "Can guests RSVP and share photos?",
        answer:
          "Yes. Guests can RSVP with attendance and a message, leave notes for you, and upload photos they take — which you approve before they appear in the gallery.",
      },
    ],
    related: ["wedding-website", "birthday-website", "event-website"],
    cta: {
      title: "Build the website your celebration deserves.",
      body: "Choose an occasion, pick a design and publish your celebration website today.",
    },
  },
];

export const SEO_LANDING_SLUGS = SEO_LANDINGS.map((landing) => landing.slug);

const BY_SLUG = new Map(SEO_LANDINGS.map((landing) => [landing.slug, landing]));

export function getSeoLanding(slug: string): SeoLanding | undefined {
  return BY_SLUG.get(slug);
}

export function isSeoLandingSlug(slug: string): boolean {
  return BY_SLUG.has(slug);
}

/** Landing pages to feature in footer/internal links. */
export const FOOTER_LANDINGS: LandingLink[] = [
  { slug: "wedding-website", label: "Wedding Websites" },
  { slug: "birthday-website", label: "Birthday Websites" },
  { slug: "naming-ceremony-website", label: "Naming Ceremony Websites" },
  { slug: "graduation-website", label: "Graduation Websites" },
  { slug: "digital-event-invitations", label: "Digital Invitations" },
];
