import { emptyContent, occasionLabel } from "@/lib/occasions";
import { celebrationImage } from "@/lib/site";
import { defaultSettingsFor, getTemplate } from "@/lib/templates";
import type {
  AlbumWithMedia,
  MediaWithUrls,
  OccasionCategorySlug,
  ProjectEvent,
  SiteContent,
  SiteRenderData,
} from "@/lib/types";

function inDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function buildDefaultContent(
  categorySlug: string,
  occasionSlug: string,
  customOccasion?: string | null,
): SiteContent {
  const content = emptyContent();
  content.title = occasionLabel(categorySlug, occasionSlug, customOccasion);
  content.tagline = "";
  return content;
}

type DemoSeed = {
  title: string;
  hostName: string;
  tagline: string;
  description: string;
  location: string;
  story: string;
  message: string;
  dressCode: string;
  venueName: string;
  venueAddress: string;
  giftInfo: string;
  thankYouMessage: string;
  events: { name: string; offsetDays: number; start: string; end: string; venue: string; description: string; dress: string }[];
  images: string[];
  extras?: Partial<SiteContent>;
};

const DEMO_SEEDS: Record<OccasionCategorySlug, DemoSeed> = {
  weddings: {
    title: "Amara & Tunde",
    hostName: "Amara & Tunde",
    tagline: "Two hearts, one beautiful beginning.",
    description:
      "Together with our families, we joyfully invite you to celebrate the beginning of our forever. Your presence would make our day complete.",
    location: "Lagos, Nigeria",
    story:
      "It began with a shared table at a friend's dinner in 2019 — a conversation that lasted until the candles burned low. What started as friendship grew into a love we could not keep to ourselves. Five cities, a thousand laughs and one unforgettable proposal later, we are ready to say yes in front of the people who matter most.",
    message: "",
    dressCode: "Elegant formal attire · Ivory, gold and sage tones welcome",
    venueName: "The Grand Hall, Eko Hotel",
    venueAddress: "Plot 1415 Adetokunbo Ademola Street, Victoria Island, Lagos",
    giftInfo:
      "Your presence is the greatest gift. If you would like to honour us with something more, a contribution towards our new home would mean the world.",
    thankYouMessage:
      "Thank you for celebrating with us and for filling our day with so much love. Every photograph and message here is a treasure we will keep forever.",
    events: [
      {
        name: "Traditional Engagement",
        offsetDays: 90,
        start: "14:00",
        end: "18:00",
        venue: "Family Compound, Ikoyi",
        description: "An afternoon of culture, music and family blessings.",
        dress: "Traditional attire in coral and gold",
      },
      {
        name: "White Wedding",
        offsetDays: 92,
        start: "11:00",
        end: "14:00",
        venue: "The Grand Hall, Eko Hotel",
        description: "The ceremony where we exchange our vows.",
        dress: "Formal · Black tie welcome",
      },
      {
        name: "Reception",
        offsetDays: 92,
        start: "15:00",
        end: "22:00",
        venue: "The Grand Hall, Eko Hotel",
        description: "Dinner, dancing and celebration into the evening.",
        dress: "Formal · Ivory, gold and sage tones welcome",
      },
    ],
    images: [
      "a joyful African wedding celebration, bride and groom laughing surrounded by guests, elegant decor with soft candlelight",
      "a romantic engagement moment, couple holding hands with a ring, warm golden hour light",
      "an elegant wedding reception table with gold accents, candles and white flowers",
      "a bride and groom first dance under warm string lights, joyful guests watching",
      "a vibrant traditional African wedding ceremony with colourful attire, drums and dancing",
      "a close-up of wedding rings on an invitation with soft florals, editorial photography",
    ],
    extras: { brideName: "Amara Obi", groomName: "Tunde Adeyemi" },
  },
  birthdays: {
    title: "Zara Turns 30",
    hostName: "Zara",
    tagline: "Thirty looks good on me.",
    description:
      "A night of good food, great music and the people I love most. Come celebrate thirty fabulous years with me.",
    location: "Abuja, Nigeria",
    story: "",
    message:
      "Thirty years of laughter, lessons and love — and I would not change a single chapter. Thank you to everyone who has walked this road with me. Here is to the next decade being even brighter.",
    dressCode: "Party chic · Come in your best celebratory colours",
    venueName: "The Terrace, Wuse II",
    venueAddress: "18 Aminu Kano Crescent, Wuse II, Abuja",
    giftInfo: "No gifts needed — just bring your dancing shoes and a story to share.",
    thankYouMessage:
      "Thank you for making my thirtieth unforgettable! Enjoy the photographs and keep sending me the memories.",
    events: [
      {
        name: "Thanksgiving",
        offsetDays: 44,
        start: "10:00",
        end: "12:30",
        venue: "City Light Chapel",
        description: "A morning of gratitude with family and close friends.",
        dress: "Smart casual · Soft pastel colours",
      },
      {
        name: "Birthday Party",
        offsetDays: 46,
        start: "18:00",
        end: "23:00",
        venue: "The Terrace, Wuse II",
        description: "Dinner, cake, live music and dancing.",
        dress: "Party chic",
      },
    ],
    images: [
      "a joyful birthday celebration scene with balloons, pastel decor and a happy woman smiling",
      "a beautiful birthday table setting with pastel cake, candles and flowers, warm celebratory atmosphere",
      "a group of friends toasting at a festive birthday dinner, warm lights, joyful",
      "a birthday portrait with confetti and balloons, editorial photography",
      "a stylish birthday dessert table with cake, macarons and candles",
      "friends dancing at a birthday party, warm evening light, candid joy",
    ],
    extras: { age: "30" },
  },
  family: {
    title: "Baby Ayomide's Naming",
    hostName: "The Okonkwo Family",
    tagline: "A new name, a new blessing.",
    description:
      "With grateful hearts, we invite you to celebrate the naming of our daughter, Ayomide. Join us as she is welcomed into our family and our faith.",
    location: "Enugu, Nigeria",
    story: "",
    message:
      "Ayomide means 'my joy has come.' She has already filled our home with more love than we knew was possible. We thank God for her and for each of you who will help us raise her.",
    dressCode: "Elegant traditional attire · White and gold tones",
    venueName: "Okonkwo Residence",
    venueAddress: "12 Bishop Onyeabor Street, GRA, Enugu",
    giftInfo: "Your prayers and presence are enough. Favourites for our little one are always welcome.",
    thankYouMessage:
      "Thank you for rejoicing with us and for the love you have shown our family. We look forward to sharing her journey with you.",
    events: [
      {
        name: "Naming Ceremony",
        offsetDays: 30,
        start: "11:00",
        end: "14:00",
        venue: "Okonkwo Residence",
        description: "The blessing and naming of baby Ayomide.",
        dress: "Elegant traditional attire",
      },
      {
        name: "Reception",
        offsetDays: 30,
        start: "14:30",
        end: "18:00",
        venue: "Okonkwo Residence Garden",
        description: "Food, music and congratulations.",
        dress: "Elegant traditional attire",
      },
    ],
    images: [
      "a tender naming ceremony for a baby, family gathered in soft warm light, elegant draping and flowers",
      "a gentle baby portrait surrounded by soft neutral flowers, warm light",
      "a happy family holding a baby together, soft natural light, joyful",
      "a beautiful celebration table with cake and white flowers, soft tones",
      "a peaceful close-up of a baby's hand holding a parent's finger",
      "family members celebrating together in an elegant living room, warm light",
    ],
    extras: {
      babyName: "Ayomide Okonkwo",
      parentsNames: "Chiamaka & Emeka Okonkwo",
    },
  },
  education: {
    title: "Class of 2026",
    hostName: "Adaora Nwosu",
    tagline: "Hard work, faith and a brand new chapter.",
    description:
      "Join us in celebrating Adaora's graduation with a First Class Honours degree in Computer Science. Come cheer her on as she steps into what comes next.",
    location: "Lagos, Nigeria",
    story: "",
    message:
      "Five years of late nights, early mornings and so many coffee cups later — we made it! To my parents, lecturers and friends: this achievement belongs to us all. Thank you for believing in me.",
    dressCode: "Smart formal · University colours welcome",
    venueName: "Main Auditorium, University of Lagos",
    venueAddress: "Akoka, Yaba, Lagos",
    giftInfo: "A note of advice for my next chapter would be a gift I would treasure.",
    thankYouMessage:
      "Thank you for celebrating this milestone with me. Here are the photographs from a day I will never forget.",
    events: [
      {
        name: "Convocation Ceremony",
        offsetDays: 50,
        start: "09:00",
        end: "13:00",
        venue: "Main Auditorium, University of Lagos",
        description: "Conferment of degrees and the chancellor's address.",
        dress: "Academic gown",
      },
      {
        name: "Celebration Dinner",
        offsetDays: 50,
        start: "16:00",
        end: "21:00",
        venue: "Golden Tulip Hotel, Ikeja",
        description: "An evening of thanks and celebration with family and friends.",
        dress: "Smart formal",
      },
    ],
    images: [
      "a proud graduate in cap and gown smiling with family, campus backdrop, golden evening light",
      "a triumphant graduation moment with cap thrown in the air, campus setting, warm light",
      "a happy graduate holding a certificate with proud parents, warm natural light",
      "a group of graduates celebrating together outdoors, joyful, golden hour",
      "a close-up of a graduation cap with tassel and flowers, editorial photography",
      "a warm graduation dinner celebration, friends toasting with glasses raised",
    ],
    extras: {
      institution: "University of Lagos",
      course: "B.Sc. Computer Science",
      achievements: [
        "First Class Honours, Computer Science",
        "Best Research Project — School of Computing",
        "Dean's List, 2022 – 2025",
      ],
      achievementMessage:
        "First Class Honours is only the headline. This degree is the sum of small, stubborn choices made every single day. Thank you to everyone who held me steady.",
    },
  },
  "academic-events": {
    title: "Crestfield University Academic Symposium 2026",
    hostName: "Crestfield University",
    tagline: "Research that moves a nation forward.",
    description:
      "A two-day academic gathering of scholars, researchers and students exploring the ideas shaping our future. Join us for keynote lectures, research presentations and an exhibition of new work.",
    location: "Ibadan, Nigeria",
    story: "",
    message:
      "Welcome to the 2026 Academic Symposium. For two days our halls become a meeting place for curious minds — from first-year students to seasoned professors. Thank you for lending your voice to the conversation.",
    dressCode: "Smart formal · Academic dress welcome",
    venueName: "The Great Hall, Crestfield University",
    venueAddress: "12 University Road, Ibadan, Oyo State",
    giftInfo: "",
    thankYouMessage:
      "Thank you to our speakers, presenters and every guest who joined us. The conversations continue — browse the photographs below.",
    events: [
      {
        name: "Keynote & Opening Session",
        offsetDays: 45,
        start: "09:00",
        end: "12:30",
        venue: "The Great Hall, Crestfield University",
        description: "Opening address, keynote lecture and a panel discussion.",
        dress: "Smart formal · Academic dress welcome",
      },
      {
        name: "Research Presentations & Exhibition",
        offsetDays: 45,
        start: "14:00",
        end: "17:30",
        venue: "Faculty of Science Exhibition Hall",
        description: "Parallel presentation tracks and a poster exhibition of current research.",
        dress: "Smart formal",
      },
      {
        name: "Closing Reception",
        offsetDays: 46,
        start: "18:00",
        end: "20:30",
        venue: "The Quadrangle Lawn, Crestfield University",
        description: "An evening of networking, music and light refreshments.",
        dress: "Smart formal",
      },
    ],
    images: [
      "a keynote lecture at an academic conference, professor speaking at a wooden lectern before a seated audience in a university auditorium, warm stage lighting, photorealistic photography, vertical composition",
      "a modern conference hall with an attentive audience, warm stage lighting, elegant minimal decor",
      "a speaker on stage at a tech conference, engaging audience, professional lighting",
      "a panel discussion on a modern stage with large screens, editorial photography",
      "a close-up of a conference badge and notebook with soft stage bokeh",
      "networking at a professional evening event, people talking, warm light",
    ],
    extras: {
      institution: "Crestfield University",
      speakers: [
        { id: "ac1", name: "Prof. Adewale Ogunleye", role: "Keynote — Universities and National Development", bio: "Professor of Economics and author of three books on African higher education." },
        { id: "ac2", name: "Dr. Amara Eze", role: "Panel — Research for Industry", bio: "Materials scientist and founder of a clean-energy research lab." },
        { id: "ac3", name: "Dr. Ibrahim Sule", role: "Panel — The Future of Teaching", bio: "Director of Teaching Innovation at Northgate Teaching Trust." },
      ],
      sponsors: ["Crestfield University", "The Aderinola Foundation", "Northgate Press", "Kora Labs"],
    },
  },
  "student-events": {
    title: "Nexus Student Association — Anniversary & Inauguration 2026",
    hostName: "Nexus Student Association",
    tagline: "One community. Many talents. A legacy in the making.",
    description:
      "Join us as the Nexus Student Association marks another year of impact and inaugurates its new executive council. An evening of speeches, awards, music and celebration with students, alumni and guests.",
    location: "Ibadan, Nigeria",
    story:
      "What began with twelve students and one borrowed projector has grown into one of the most active student communities on campus. Every project, every event and every friendship has been built by members who believed a small group could do big things.",
    message:
      "To our members, alumni and supporters — thank you for making Nexus what it is today. To our incoming executives: the pen is now in your hands. Lead boldly.",
    dressCode: "Smart casual · Violet & white",
    venueName: "Crestfield University Students' Union Hall",
    venueAddress: "Crestfield University, 12 University Road, Ibadan",
    giftInfo: "",
    thankYouMessage:
      "Thank you for celebrating with us. Here's to another year of impact — browse the photographs below.",
    events: [
      {
        name: "Anniversary & Awards Dinner",
        offsetDays: 35,
        start: "17:00",
        end: "20:00",
        venue: "Crestfield University Students' Union Hall",
        description: "Dinner, speeches and awards celebrating the year's achievements.",
        dress: "Smart casual · Violet & white",
      },
      {
        name: "Inauguration & Afterparty",
        offsetDays: 35,
        start: "20:00",
        end: "23:00",
        venue: "Crestfield University Students' Union Hall",
        description: "Swearing-in of the new executive council followed by music and dancing.",
        dress: "Smart casual",
      },
    ],
    images: [
      "student association executives in matching branded shirts at an inauguration ceremony on campus, proud and smiling, photorealistic photography, vertical composition",
      "a lively campus cultural night celebration, students in colourful Nigerian attire dancing under warm string lights, joyful, photorealistic photography, vertical composition",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "a group of friends toasting at a festive birthday dinner, warm lights, joyful",
      "a group of alumni in smart attire at a reunion dinner, warm evening light, photorealistic photography, vertical composition",
      "a student awards night on a campus stage, golden confetti falling as a smiling student receives a trophy, spotlights, photorealistic photography, vertical composition",
    ],
    extras: {
      institution: "Crestfield University",
      speakers: [
        { id: "st1", name: "Chidinma Okafor", role: "Guest Speaker — Leading While Young", bio: "Former student union president and youth leadership coach." },
        { id: "st2", name: "Tobi Adebanjo", role: "Outgoing President's Address", bio: "Outgoing president of the Nexus Student Association." },
      ],
      achievements: [
        "Outstanding Student-Led Initiative of the Year",
        "Best Student Association Community Project",
        "Most Improved Association",
      ],
      achievementMessage:
        "These honours belong to every member who showed up, volunteered and served this year.",
    },
  },
  corporate: {
    title: "Horizon Tech Summit 2026",
    hostName: "Horizon Technologies",
    tagline: "Shaping what comes next.",
    description:
      "A full-day summit bringing together product leaders, engineers and founders to explore the next wave of technology across Africa. Two stages, ten talks and a room built for connection.",
    location: "Abuja, Nigeria",
    story: "",
    message: "",
    dressCode: "Business casual",
    venueName: "International Conference Centre",
    venueAddress: "Herbert Macaulay Way, Central Business District, Abuja",
    giftInfo: "",
    thankYouMessage:
      "Thank you to every speaker, sponsor and guest who made the Horizon Tech Summit a success.",
    events: [
      {
        name: "Day 1 — Conference",
        offsetDays: 60,
        start: "09:00",
        end: "17:00",
        venue: "International Conference Centre",
        description: "Keynotes, panels and breakout sessions across two stages.",
        dress: "Business casual",
      },
      {
        name: "Networking Evening",
        offsetDays: 60,
        start: "18:30",
        end: "22:00",
        venue: "The Glass Lounge, Central Area",
        description: "Drinks, demos and conversation with peers.",
        dress: "Business casual",
      },
    ],
    images: [
      "a modern conference hall with an attentive audience, warm stage lighting, elegant minimal decor",
      "a speaker on stage at a tech conference, engaging audience, professional lighting",
      "a panel discussion on a modern stage with large screens, editorial photography",
      "a refined corporate gala interior with elegant table settings and warm ambient lighting",
      "networking at a professional evening event, people talking, warm light",
      "a close-up of a conference badge and notebook with soft stage bokeh",
    ],
    extras: {
      companyName: "Horizon Technologies",
      speakers: [
        { id: "s1", name: "Dr. Ngozi Balogun", role: "Keynote — The Next Decade of AI", bio: "Researcher and author on African AI infrastructure." },
        { id: "s2", name: "Kunle Adebayo", role: "Product Leadership in Emerging Markets", bio: "VP of Product at a pan-African fintech." },
        { id: "s3", name: "Efe Martins", role: "Scaling Engineering Teams", bio: "CTO and engineering community builder." },
      ],
      sponsors: ["Horizon Technologies", "Northgate Capital", "Cloudline", "Kora Labs", "Ardent Bank"],
    },
  },
  other: {
    title: "A Golden Anniversary",
    hostName: "Mr. & Mrs. Adebayo",
    tagline: "Fifty years of love, faith and family.",
    description:
      "After fifty years of marriage, we invite you to celebrate our golden anniversary with an evening of thanksgiving, stories and music.",
    location: "Ibadan, Nigeria",
    story:
      "We met at a mutual friend's wedding in 1974. Fifty years later, we have built a home, raised a family and collected far more memories than we could ever count. We would love for you to come and celebrate the story with us.",
    message: "",
    dressCode: "Elegant formal · Gold and white",
    venueName: "The Heritage Ballroom",
    venueAddress: "8 Jericho Road, Ibadan, Oyo State",
    giftInfo: "No gifts, please — just come and share the evening with us.",
    thankYouMessage:
      "Thank you for celebrating fifty golden years with us. Your presence and your stories made the evening unforgettable.",
    events: [
      {
        name: "Thanksgiving Service",
        offsetDays: 70,
        start: "10:00",
        end: "12:00",
        venue: "St. James Cathedral",
        description: "A service of thanksgiving for fifty years of marriage.",
        dress: "Elegant formal · Gold and white",
      },
      {
        name: "Golden Reception",
        offsetDays: 70,
        start: "14:00",
        end: "20:00",
        venue: "The Heritage Ballroom",
        description: "Dinner, stories, music and dancing.",
        dress: "Elegant formal · Gold and white",
      },
    ],
    images: [
      "an elegant anniversary celebration, an older couple toasting with champagne among soft florals",
      "a warm anniversary portrait of an older couple holding hands and laughing, golden light",
      "a golden anniversary dinner table with candles, gold accents and white roses",
      "a couple dancing at their anniversary celebration, guests applauding, warm light",
      "a close-up of golden wedding bands on a soft floral background, editorial photography",
      "three generations of a family celebrating together, warm and joyful",
    ],
    extras: {},
  },
};

/** Demo content for occasion-specific templates; falls back to the category seed when absent. */
export const OCCASION_SEEDS: Record<string, DemoSeed> = {
  "birthday-kids": {
    title: "Zara Turns One",
    hostName: "Zara",
    tagline: "Our little sunshine turns one!",
    description:
      "Balloons, cake and our favourite tiny guest of honour. Join us for a morning of giggles, games and confetti as Zara celebrates her very first birthday.",
    location: "Lekki, Lagos",
    story: "",
    message:
      "One year of first smiles, first steps and a whole lot of joy. Thank you for loving our little one so well — come celebrate her with cake and confetti!",
    dressCode: "Colourful and comfy · Party hats provided",
    venueName: "The Garden Room, Lekki",
    venueAddress: "4 Admiralty Way, Lekki Phase 1, Lagos",
    giftInfo: "Your presence is the best present. Small toys and picture books are welcome if you insist!",
    thankYouMessage:
      "Thank you for making Zara's first birthday so special! Enjoy the photos and send us your favourites.",
    events: [
      {
        name: "Birthday Party",
        offsetDays: 30,
        start: "11:00",
        end: "13:30",
        venue: "The Garden Room, Lekki",
        description: "Games, songs and plenty of confetti for our one-year-old.",
        dress: "Colourful and comfy",
      },
      {
        name: "Cake & Pictures",
        offsetDays: 30,
        start: "13:30",
        end: "15:00",
        venue: "The Garden Room, Lekki",
        description: "Cake cutting, pictures and time to play.",
        dress: "Colourful and comfy",
      },
    ],
    images: [
      "a joyful child's first birthday party with colourful balloons, a smash cake and bunting, bright and playful, photorealistic lifestyle photography, vertical composition",
      "a colourful kids birthday table with a layered cake, candy and balloons, playful and bright, photorealistic lifestyle photography, vertical composition",
      "a happy toddler laughing at a birthday party with confetti and party hats, soft bright light, photorealistic lifestyle photography, vertical composition",
      "a joyful birthday celebration scene with balloons, pastel decor and a happy woman smiling",
      "a stylish birthday dessert table with cake, macarons and candles",
      "a beautiful celebration table with cake and white flowers, soft tones",
    ],
    extras: { age: "1" },
  },
  anniversary: {
    title: "Forty Years, One Love Story",
    hostName: "The Adebayo Family",
    tagline: "Forty years of love, faith and family.",
    description:
      "After forty years of marriage, we invite you to celebrate our ruby anniversary with an evening of thanksgiving, stories and music.",
    location: "Ibadan, Nigeria",
    story:
      "We met at a mutual friend's wedding in 1986. Forty years later, we have built a home, raised a family and collected far more memories than we could ever count. We would love for you to come and celebrate the story with us.",
    message: "",
    dressCode: "Elegant formal · Ruby red and gold",
    venueName: "The Heritage Ballroom",
    venueAddress: "8 Jericho Road, Ibadan, Oyo State",
    giftInfo: "Your presence is the greatest gift. If you would like to bless us, a contribution to our favourite charity would mean the world.",
    thankYouMessage:
      "Thank you for celebrating forty wonderful years with us. Every photograph and note here is a treasure we will keep forever.",
    events: [
      {
        name: "Thanksgiving Service",
        offsetDays: 70,
        start: "10:00",
        end: "12:00",
        venue: "St. James Cathedral",
        description: "A service of thanksgiving for forty years of marriage.",
        dress: "Elegant formal · Ruby red and gold",
      },
      {
        name: "Anniversary Dinner",
        offsetDays: 70,
        start: "16:00",
        end: "22:00",
        venue: "The Heritage Ballroom",
        description: "Dinner, stories, music and dancing.",
        dress: "Elegant formal · Ruby red and gold",
      },
    ],
    images: [
      "an elegant anniversary celebration, an older couple toasting with champagne among soft florals",
      "a golden anniversary dinner table with candles, gold accents and white roses",
      "a warm anniversary portrait of an older couple holding hands and laughing, golden light",
      "a couple dancing at their anniversary celebration, guests applauding, warm light",
      "a close-up of golden wedding bands on a soft floral background, editorial photography",
      "three generations of a family celebrating together, warm and joyful",
    ],
    extras: {},
  },
  engagement: {
    title: "Ngozi & David",
    hostName: "Ngozi & David",
    tagline: "We're getting married — come celebrate the yes!",
    description:
      "With joyful hearts, we invite our closest family and friends to an engagement party as we celebrate our promise to each other.",
    location: "Abuja, Nigeria",
    story: "",
    message:
      "From our first conversation to a question on one knee, every step has led us here. Thank you for being part of our story — come toast to the beginning of forever with us.",
    dressCode: "Cocktail chic · Cream, ruby and gold tones welcome",
    venueName: "The Garden Pavilion, Wuse II",
    venueAddress: "22 Aminu Kano Crescent, Wuse II, Abuja",
    giftInfo: "Your presence is enough. If you wish, a note for our future home would be lovely.",
    thankYouMessage:
      "Thank you for celebrating our engagement with us! Here are our favourite moments from the evening.",
    events: [
      {
        name: "Family Introduction",
        offsetDays: 33,
        start: "12:00",
        end: "16:00",
        venue: "Family Residence, Maitama",
        description: "A warm afternoon of introductions and blessings.",
        dress: "Traditional attire",
      },
      {
        name: "Engagement Party",
        offsetDays: 35,
        start: "17:00",
        end: "22:00",
        venue: "The Garden Pavilion, Wuse II",
        description: "An evening of toasts, dinner and celebration.",
        dress: "Cocktail chic",
      },
    ],
    images: [
      "a romantic engagement moment, couple holding hands with a ring, warm golden hour light",
      "a radiant bride and groom smiling during a golden hour celebration, elegant florals and warm romantic atmosphere",
      "a close-up of wedding rings on an invitation with soft florals, editorial photography",
      "an elegant wedding reception table with gold accents, candles and white flowers",
      "an elegant celebration scene with soft florals and warm candlelight, refined and romantic",
      "a vibrant traditional African ceremony with colourful intricate attire, drums and joyful dancing",
    ],
    extras: { brideName: "Ngozi Okoro", groomName: "David Bassey" },
  },
  "baby-dedication": {
    title: "Grace's Dedication",
    hostName: "The Eze Family",
    tagline: "Dedicated to God, surrounded by love.",
    description:
      "With grateful hearts, we invite you to join us for the dedication of our daughter, Grace, as we give thanks for her life and entrust her to the Lord.",
    location: "Enugu, Nigeria",
    story: "",
    message:
      "Grace has filled our home with warmth we did not know we were missing. Today we dedicate her back to God and to the village that will help raise her. Thank you for standing with us.",
    dressCode: "Soft neutrals · White, cream and gold",
    venueName: "Cornerstone Chapel",
    venueAddress: "5 Chime Lane, GRA, Enugu",
    giftInfo: "Your prayers and presence are all we ask for.",
    thankYouMessage:
      "Thank you for praying over our family and rejoicing with us. Enjoy these moments from her special day.",
    events: [
      {
        name: "Dedication Service",
        offsetDays: 40,
        start: "10:00",
        end: "12:00",
        venue: "Cornerstone Chapel",
        description: "A service of blessing and dedication for baby Grace.",
        dress: "Soft neutrals",
      },
      {
        name: "Family Reception",
        offsetDays: 40,
        start: "13:00",
        end: "17:00",
        venue: "Eze Residence",
        description: "Lunch, cake and celebration with family and friends.",
        dress: "Soft neutrals",
      },
    ],
    images: [
      "a serene baby dedication gathering, soft neutral tones, family praying together gently",
      "a gentle baby portrait surrounded by soft neutral flowers, warm light",
      "a happy family holding a baby together, soft natural light, joyful",
      "a peaceful close-up of a baby's hand holding a parent's finger",
      "a beautiful celebration table with cake and white flowers, soft tones",
      "family members celebrating together in an elegant living room, warm light",
    ],
    extras: { babyName: "Grace Eze", parentsNames: "Adaeze & Chuka Eze" },
  },
  christening: {
    title: "Amara's Christening",
    hostName: "The Nwosu Family",
    tagline: "A new child of grace.",
    description:
      "Together with our family and friends, we invite you to the christening of our daughter, Amara — a morning of blessing, candlelight and thanksgiving.",
    location: "Lagos, Nigeria",
    story: "",
    message:
      "Amara means 'grace', and that is exactly what she has brought into our lives. Join us as we welcome her into the church family and celebrate with a gathering afterwards.",
    dressCode: "Sunday best · White and soft blue",
    venueName: "St. Mary's Catholic Church",
    venueAddress: "12 Catholic Mission Street, Lagos Island, Lagos",
    giftInfo: "Your presence and prayers are enough.",
    thankYouMessage:
      "Thank you for celebrating Amara's christening with us. Here are the memories we will cherish forever.",
    events: [
      {
        name: "Christening Service",
        offsetDays: 45,
        start: "09:30",
        end: "11:30",
        venue: "St. Mary's Catholic Church",
        description: "The baptism and blessing of baby Amara.",
        dress: "Sunday best",
      },
      {
        name: "Celebration Lunch",
        offsetDays: 45,
        start: "13:00",
        end: "17:00",
        venue: "The Nwosu Residence, Ikoyi",
        description: "Lunch and cake with family and friends.",
        dress: "Sunday best",
      },
    ],
    images: [
      "a baby christening ceremony in a sunlit church with a white gown and candlelight, gentle and sacred, photorealistic photography, vertical composition",
      "a family gathered around a baptism font in a bright church, soft light and white flowers, photorealistic photography, vertical composition",
      "a gentle baby portrait surrounded by soft neutral flowers, warm light",
      "a happy family holding a baby together, soft natural light, joyful",
      "a beautiful celebration table with cake and white flowers, soft tones",
      "a gentle baby naming ceremony scene, soft neutral tones with delicate flowers and warm light",
    ],
    extras: { babyName: "Amara Nwosu", parentsNames: "Ifeoma & Obinna Nwosu" },
  },
  aqiqah: {
    title: "Aqiqah for Zayd",
    hostName: "The Bello Family",
    tagline: "A gift of blessing, a child of light.",
    description:
      "With hearts full of gratitude, we invite you to share in the aqiqah of our son, Zayd — a morning of prayers, family and a feast of thanksgiving.",
    location: "Kano, Nigeria",
    story: "",
    message:
      "We thank Allah for the safe arrival of Zayd, a light in our home. Your prayers and presence mean the world to us as we celebrate this blessing together.",
    dressCode: "Modest and elegant · Soft green, white and gold",
    venueName: "Bello Residence",
    venueAddress: "14 Alu Avenue, Nasarawa GRA, Kano",
    giftInfo: "Your prayers and presence are enough.",
    thankYouMessage:
      "Jazakumullahu khairan for sharing this blessed day with us. Thank you for the love you showed our family.",
    events: [
      {
        name: "Aqiqah Thanksgiving",
        offsetDays: 30,
        start: "10:00",
        end: "12:00",
        venue: "Bello Residence",
        description: "Duas, thanksgiving and family blessings for baby Zayd.",
        dress: "Modest and elegant",
      },
      {
        name: "Aqiqah Feast",
        offsetDays: 30,
        start: "12:30",
        end: "16:00",
        venue: "Bello Residence Courtyard",
        description: "A meal shared with family, neighbours and friends.",
        dress: "Modest and elegant",
      },
    ],
    images: [
      "an elegant aqiqah celebration for a newborn, soft green and gold decor, family gathered warmly, photorealistic photography, vertical composition",
      "a warm Islamic aqiqah gathering with lanterns and a beautifully set table, family and friends, photorealistic photography, vertical composition",
      "a happy family holding a baby together, soft natural light, joyful",
      "a peaceful close-up of a baby's hand holding a parent's finger",
      "a beautiful celebration table with cake and white flowers, soft tones",
      "family members celebrating together in an elegant living room, warm light",
    ],
    extras: { babyName: "Zayd Bello", parentsNames: "Amina & Ibrahim Bello" },
  },
  retirement: {
    title: "Professor Okafor's Retirement",
    hostName: "The Okafor Family",
    tagline: "Thirty-five years of teaching, and a new chapter begins.",
    description:
      "After thirty-five years of dedicated service, we invite you to celebrate Professor Emeka Okafor's retirement — an evening of thanks, stories and well wishes.",
    location: "Abuja, Nigeria",
    story: "",
    message:
      "Thirty-five years of lectures, mentorship and quiet service to others. Dad, you have taught us that work is love made visible. We are so proud of you. Here is to the next chapter!",
    dressCode: "Smart formal · Bronze and cream",
    venueName: "The Grand Ballroom, Transcorp Hilton",
    venueAddress: "1 Aguiyi Ironsi Street, Maitama, Abuja",
    giftInfo: "Your presence and your favourite stories are the greatest gifts. A note for his next chapter would be lovely.",
    thankYouMessage:
      "Thank you for celebrating this milestone with us. Each message and photograph here is a reminder of how many lives he has touched.",
    events: [
      {
        name: "Thanksgiving Service",
        offsetDays: 55,
        start: "10:00",
        end: "12:00",
        venue: "St. Peter's Chapel, Abuja",
        description: "A service of thanks for a career of service.",
        dress: "Smart formal",
      },
      {
        name: "Retirement Dinner",
        offsetDays: 55,
        start: "18:00",
        end: "22:30",
        venue: "The Grand Ballroom, Transcorp Hilton",
        description: "Dinner, speeches, music and dancing.",
        dress: "Smart formal",
      },
    ],
    images: [
      "a warm retirement celebration, colleagues applauding a smiling guest of honour with flowers",
      "networking at a professional evening event, people talking, warm light",
      "a refined corporate gala interior with elegant table settings and warm ambient lighting",
      "three generations of a family celebrating together, warm and joyful",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "family members celebrating together in an elegant living room, warm light",
    ],
    extras: { companyName: "University of Abuja" },
  },
  reunion: {
    title: "The Adeyemi Family Reunion",
    hostName: "The Adeyemi Family",
    tagline: "Generations apart, gathered as one.",
    description:
      "It has been far too long! We invite every branch of the Adeyemi family to a joyful weekend of food, laughter and catching up — from the youngest to the eldest.",
    location: "Ibadan, Nigeria",
    story: "",
    message:
      "Family is where life begins and love never ends. Whether you are flying in or driving across town, come home — there is a seat waiting for you, and a plate to match.",
    dressCode: "Easy elegance · Earth tones and bold prints welcome",
    venueName: "Adeyemi Family Compound",
    venueAddress: "9 Ring Road, Oluyole, Ibadan, Oyo State",
    giftInfo: "Bring a story and your appetite — nothing else is needed.",
    thankYouMessage:
      "Thank you for coming home! Here are the photographs from our reunion — share them far and wide.",
    events: [
      {
        name: "Welcome Gathering",
        offsetDays: 65,
        start: "16:00",
        end: "21:00",
        venue: "Adeyemi Family Compound",
        description: "Arrivals, food, music and long-overdue hugs.",
        dress: "Easy elegance",
      },
      {
        name: "Family Dinner & Awards",
        offsetDays: 67,
        start: "17:00",
        end: "22:00",
        venue: "Adeyemi Family Compound",
        description: "A feast, family stories and awards for the youngest and the eldest.",
        dress: "Family colours",
      },
    ],
    images: [
      "a large joyful family reunion outdoors, generations gathered together in warm afternoon light",
      "three generations of a family celebrating together, warm and joyful",
      "a vibrant traditional African ceremony with colourful intricate attire, drums and joyful dancing",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "family members celebrating together in an elegant living room, warm light",
      "a group of friends toasting at a festive birthday dinner, warm lights, joyful",
    ],
    extras: {},
  },
  "reunion-school": {
    title: "Class of '06 Reunion",
    hostName: "Class of 2006",
    tagline: "Twenty years later — same faces, same laughter.",
    description:
      "It started with a group chat and became a reunion. Join the Class of 2006 for a campus tour, dinner and a night of memories as we celebrate twenty years since graduation.",
    location: "Lagos, Nigeria",
    story: "",
    message:
      "Twenty years have taken us to different cities and careers, but the corridors of our old school still feel like home. Come back, catch up and remember who you were before the world told you what to be.",
    dressCode: "Smart casual for the day · Evening wear for dinner",
    venueName: "St. Andrew's College",
    venueAddress: "15 College Road, Yaba, Lagos",
    giftInfo: "Your presence is the gift. If you wish, a contribution to the school's library fund would be a lovely way to give back.",
    thankYouMessage:
      "Thank you to everyone who came back and made this reunion one for the books. Here are the photographs — tag yourself!",
    events: [
      {
        name: "Campus Tour & Catch-up",
        offsetDays: 60,
        start: "11:00",
        end: "15:00",
        venue: "St. Andrew's College, Yaba",
        description: "Walk the old corridors, find your classroom and meet old classmates.",
        dress: "Smart casual",
      },
      {
        name: "Reunion Dinner & Dance",
        offsetDays: 60,
        start: "18:00",
        end: "23:00",
        venue: "The Ballroom, Eko Hotels & Suites",
        description: "Dinner, awards, music and dancing.",
        dress: "Evening wear",
      },
    ],
    images: [
      "old classmates reuniting at a school reunion, laughing together outdoors on campus, warm afternoon light, photorealistic photography, vertical composition",
      "a group of alumni in smart attire at a reunion dinner, warm evening light, photorealistic photography, vertical composition",
      "a group of graduates celebrating together outdoors, joyful, golden hour",
      "a warm graduation dinner celebration, friends toasting with glasses raised",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "family members celebrating together in an elegant living room, warm light",
    ],
    extras: {
      institution: "St. Andrew's College",
      achievements: ["Class of 2006", "Head Boy, 2005 / 2006", "Inter-house Sports Champions, 2004"],
      achievementMessage:
        "Twenty years on, the trophies have tarnished and the uniforms no longer fit — but the friendships are exactly where we left them.",
    },
  },
  housewarming: {
    title: "The Adekunle's Housewarming",
    hostName: "The Adekunle Family",
    tagline: "A new address, an open door.",
    description:
      "We finally have a place to call our own — and we want to fill it with the people we love. Join us for our housewarming: an open house with food, music and plenty of joy.",
    location: "Lekki, Lagos",
    story: "",
    message:
      "After years of saving, planning and hoping, we turned the key for the first time and breathed a sigh of relief. Come celebrate this new chapter with us — the kettle is on and the door is open.",
    dressCode: "Come as you are · Smart casual",
    venueName: "Adekunle Residence",
    venueAddress: "7 Crescent Close, Lekki Phase 1, Lagos",
    giftInfo: "Your presence is the best gift. If you would like to bring something, a small plant or a book for our shelves would be lovely.",
    thankYouMessage:
      "Thank you for blessing our new home with your presence. Here are the memories from the day!",
    events: [
      {
        name: "Thanksgiving & Blessing",
        offsetDays: 40,
        start: "14:00",
        end: "15:00",
        venue: "Adekunle Residence",
        description: "A short blessing of the new home.",
        dress: "Smart casual",
      },
      {
        name: "Housewarming Gathering",
        offsetDays: 40,
        start: "15:00",
        end: "21:00",
        venue: "Adekunle Residence",
        description: "Open house: tour, food, music and good company.",
        dress: "Smart casual",
      },
    ],
    images: [
      "a tasteful housewarming gathering, guests mingling in a bright modern home with fresh flowers",
      "family members celebrating together in an elegant living room, warm light",
      "a beautiful celebration table with cake and white flowers, soft tones",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "three generations of a family celebrating together, warm and joyful",
      "a stylish birthday dessert table with cake, macarons and candles",
    ],
    extras: {},
  },
  "religious-celebration": {
    title: "Annual Thanksgiving Service",
    hostName: "Grace Assembly",
    tagline: "Come with a grateful heart.",
    description:
      "Join our church family for a joyful service of thanksgiving — an evening of worship, testimonies and shared joy as we honour the faithfulness of the past year.",
    location: "Abuja, Nigeria",
    story: "",
    message:
      "Every good and perfect gift comes from above. As we gather to give thanks, we remember the answered prayers, the quiet miracles and the community that carried us through. Come and worship with us.",
    dressCode: "Sunday best · Royal blue and gold",
    venueName: "Grace Assembly Hall",
    venueAddress: "3 Worship Avenue, Gwarinpa, Abuja",
    giftInfo: "Your presence is our joy. If you would like to give thanks, an offering for the community food drive is welcome.",
    thankYouMessage:
      "Thank you for lifting your voice with us. May the joy of this day carry you through the year.",
    events: [
      {
        name: "Thanksgiving Service",
        offsetDays: 25,
        start: "09:00",
        end: "11:30",
        venue: "Grace Assembly Hall",
        description: "Worship, thanksgiving and a word of encouragement.",
        dress: "Sunday best",
      },
      {
        name: "Celebration Lunch",
        offsetDays: 25,
        start: "12:30",
        end: "16:00",
        venue: "Grace Assembly Hall",
        description: "A shared meal and fellowship.",
        dress: "Sunday best",
      },
    ],
    images: [
      "a peaceful religious celebration in a softly lit hall, community gathered with warm candlelight",
      "a gospel choir singing in a warmly lit church, joyful thanksgiving celebration, photorealistic photography, vertical composition",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "three generations of a family celebrating together, warm and joyful",
      "a beautiful celebration table with cake and white flowers, soft tones",
      "family members celebrating together in an elegant living room, warm light",
    ],
    extras: {},
  },
  memorial: {
    title: "A Celebration of Life — Marian Osei",
    hostName: "The Osei Family",
    tagline: "Remembering a life that gave so much.",
    description:
      "With gratitude for the years we shared, we invite family and friends to a service of remembrance to honour the life of Marian Osei — a beloved mother, sister, friend and mentor.",
    location: "Lagos, Nigeria",
    story: "",
    message:
      "Marian gave warmth to everyone who walked into her home. Today we gather not only to grieve, but to celebrate the laughter, the lessons and the long table she set for so many. Please join us as we remember her.",
    dressCode: "Soft and comfortable · White, dove grey and soft blue",
    venueName: "The Chapel of Peace",
    venueAddress: "22 Peace Avenue, Surulere, Lagos",
    giftInfo: "In lieu of flowers, the family asks that you share a memory in the guestbook or quietly support the education fund.",
    thankYouMessage:
      "Thank you for holding our family in your thoughts and prayers. Your messages and memories mean more than words can say.",
    events: [
      {
        name: "Service of Remembrance",
        offsetDays: 35,
        start: "10:00",
        end: "12:00",
        venue: "The Chapel of Peace",
        description: "A service of hope, music and remembrance.",
        dress: "Soft and comfortable",
      },
      {
        name: "Reception & Memory Sharing",
        offsetDays: 35,
        start: "13:00",
        end: "16:00",
        venue: "The Osei Residence",
        description: "Refreshments and time to share stories of Marian.",
        dress: "Soft and comfortable",
      },
    ],
    images: [
      "a peaceful memorial gathering with white flowers and soft candlelight, serene and respectful mood",
      "a celebration of life gathering with candles, framed photographs and white lilies, warm gentle light, photorealistic photography, vertical composition",
      "an elegant celebration scene with soft florals and warm candlelight, refined and romantic",
      "three generations of a family celebrating together, warm and joyful",
      "family members celebrating together in an elegant living room, warm light",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
    ],
    extras: {},
  },
  "corporate-awards": {
    title: "The 2026 Excellence Awards",
    hostName: "Meridian Group",
    tagline: "A night to crown the year's best.",
    description:
      "An evening of glamour, gratitude and recognition as we celebrate the people and teams who made this year extraordinary — with dinner, live music and the presentation of the 2026 Excellence Awards.",
    location: "Lagos, Nigeria",
    story: "",
    message: "",
    dressCode: "Black tie · Evening gowns welcome",
    venueName: "The Grand Ballroom, Eko Hotels & Suites",
    venueAddress: "Plot 1415 Adetokunbo Ademola Street, Victoria Island, Lagos",
    giftInfo: "",
    thankYouMessage:
      "Thank you to everyone who joined us in celebrating our winners and our teams. Here are the highlights from an unforgettable night.",
    events: [
      {
        name: "Networking & Cocktails",
        offsetDays: 50,
        start: "17:30",
        end: "18:30",
        venue: "The Sky Lounge, Eko Hotels & Suites",
        description: "Cocktails and photographs before the gala.",
        dress: "Black tie",
      },
      {
        name: "Awards Gala",
        offsetDays: 50,
        start: "18:30",
        end: "23:00",
        venue: "The Grand Ballroom, Eko Hotels & Suites",
        description: "Dinner, music and the presentation of the Excellence Awards.",
        dress: "Black tie",
      },
    ],
    images: [
      "an elegant award ceremony stage with golden accents and a glowing spotlight, refined atmosphere",
      "a glamorous awards night with a golden trophy on stage and elegant audience, spotlights, photorealistic photography, vertical composition",
      "a refined corporate gala interior with elegant table settings and warm ambient lighting",
      "networking at a professional evening event, people talking, warm light",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "a close-up of a conference badge and notebook with soft stage bokeh",
    ],
    extras: { companyName: "Meridian Group" },
  },
  "corporate-launch": {
    title: "Lumen — The Launch Night",
    hostName: "Northgate Labs",
    tagline: "The next chapter goes live.",
    description:
      "After months of building in stealth, we are ready to show you what we made. Join us for the official launch of Lumen — an evening of demos, drinks and first looks.",
    location: "Abuja, Nigeria",
    story: "",
    message: "",
    dressCode: "Smart casual · Dark tones with a splash of colour",
    venueName: "The Shed, Central Business District",
    venueAddress: "4 Constitution Avenue, Central Area, Abuja",
    giftInfo: "",
    thankYouMessage:
      "Thank you for being part of launch night. Here are the highlights from an electric evening.",
    events: [
      {
        name: "Press & Partners Preview",
        offsetDays: 40,
        start: "16:30",
        end: "18:00",
        venue: "The Shed — Studio Room",
        description: "A preview of what is coming next.",
        dress: "Smart casual",
      },
      {
        name: "Launch Night",
        offsetDays: 40,
        start: "18:00",
        end: "23:00",
        venue: "The Shed, Central Business District",
        description: "Demos, keynote and first hands-on with Lumen.",
        dress: "Smart casual",
      },
    ],
    images: [
      "a product launch event with a glowing presentation screen on a dark stage, modern audience, photorealistic photography, vertical composition",
      "a modern company launch party with neon accents and guests networking, energetic, photorealistic photography, vertical composition",
      "a speaker on stage at a tech conference, engaging audience, professional lighting",
      "a panel discussion on a modern stage with large screens, editorial photography",
      "a modern conference hall with an attentive audience, warm stage lighting, elegant minimal decor",
      "networking at a professional evening event, people talking, warm light",
    ],
    extras: { companyName: "Northgate Labs" },
  },
  other: {
    title: "A New Beginning",
    hostName: "Tolu Adewale",
    tagline: "A season worth celebrating — with the people who made it possible.",
    description:
      "A little gathering to mark a big new chapter: a new city, a new season and so much to be thankful for. Come celebrate with food, music and the people who make life sweet.",
    location: "Lagos, Nigeria",
    story: "",
    message:
      "Some milestones are planned and some arrive quietly. This one — a new beginning — deserves a room full of the people who stood by me through it. Thank you for being part of it.",
    dressCode: "Easy elegance · Come in your favourite colour",
    venueName: "The Loft, Yaba",
    venueAddress: "11 Herbert Macaulay Way, Yaba, Lagos",
    giftInfo: "Your presence is the best gift. Bring a story and your appetite.",
    thankYouMessage:
      "Thank you for celebrating this new beginning with me. Here are the moments I want to remember forever.",
    events: [
      {
        name: "Celebration Gathering",
        offsetDays: 35,
        start: "17:00",
        end: "22:00",
        venue: "The Loft, Yaba",
        description: "Food, music, speeches and dancing.",
        dress: "Easy elegance",
      },
      {
        name: "Brunch & Reconnection",
        offsetDays: 37,
        start: "12:00",
        end: "15:00",
        venue: "The Loft, Yaba",
        description: "A relaxed brunch with good company.",
        dress: "Smart casual",
      },
    ],
    images: [
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "a beautiful celebration table with cake and white flowers, soft tones",
      "family members celebrating together in an elegant living room, warm light",
      "a group of friends toasting at a festive birthday dinner, warm lights, joyful",
      "friends dancing at a birthday party, warm evening light, candid joy",
      "a stylish birthday dessert table with cake, macarons and candles",
    ],
    extras: {},
  },

  /* Academic events */
  "academic-matriculation": {
    title: "Matriculation Ceremony 2026",
    hostName: "Crestfield University",
    tagline: "Welcome to the beginning of something remarkable.",
    description:
      "Crestfield University formally welcomes its newest students into the academic community. Join us as the incoming class takes the matriculation oath and begins a new chapter.",
    location: "Ibadan, Nigeria",
    story: "",
    message:
      "To our newest students: today you join a community of scholars that has shaped leaders for generations. Work hard, stay curious and look after one another.",
    dressCode: "Academic gown · Smart formal for guests",
    venueName: "The Great Hall, Crestfield University",
    venueAddress: "12 University Road, Ibadan, Oyo State",
    giftInfo: "",
    thankYouMessage:
      "Welcome to the Crestfield family. We are proud to have you with us — enjoy the photographs from your first day.",
    events: [
      {
        name: "Matriculation Ceremony",
        offsetDays: 30,
        start: "09:00",
        end: "12:00",
        venue: "The Great Hall, Crestfield University",
        description: "Formal admission of the incoming class and the matriculation oath.",
        dress: "Academic gown · Smart formal for guests",
      },
      {
        name: "Parents & Guardians Reception",
        offsetDays: 30,
        start: "13:00",
        end: "15:00",
        venue: "The Quadrangle Lawn, Crestfield University",
        description: "Light refreshments and a chance to meet faculty and student services.",
        dress: "Smart formal",
      },
    ],
    images: [
      "a university matriculation ceremony in a grand historic hall, students in black academic gowns and caps standing in rows, warm golden light, photorealistic photography, vertical composition",
      "a keynote lecture at an academic conference, professor speaking at a wooden lectern before a seated audience in a university auditorium, warm stage lighting, photorealistic photography, vertical composition",
      "a modern conference hall with an attentive audience, warm stage lighting, elegant minimal decor",
      "a speaker on stage at a tech conference, engaging audience, professional lighting",
      "a close-up of a conference badge and notebook with soft stage bokeh",
      "networking at a professional evening event, people talking, warm light",
    ],
    extras: {
      institution: "Crestfield University",
      speakers: [
        { id: "m1", name: "Prof. Folake Adeyemi", role: "Vice-Chancellor's Welcome Address", bio: "Vice-Chancellor of Crestfield University and professor of history." },
        { id: "m2", name: "Dr. Samuel Okoro", role: "Guest Speaker — The Next Four Years", bio: "Alumnus, author and mentor to first-generation students." },
      ],
    },
  },
  "academic-anniversary": {
    title: "Crestfield College of Arts — 50th Anniversary",
    hostName: "Crestfield College of Arts",
    tagline: "Fifty years of scholarship, service and story.",
    description:
      "Five decades ago, a small college opened its doors with a bold promise. Join alumni, faculty, students and friends as we celebrate fifty years of Crestfield College of Arts with a founders' lecture, an exhibition and a gala dinner.",
    location: "Ibadan, Nigeria",
    story:
      "Founded in 1976 with three departments and ninety students, Crestfield College of Arts has grown into a vibrant home for the humanities, training generations of teachers, writers, artists and public servants. This anniversary honours everyone who built it — and everyone who carries it forward.",
    message:
      "For fifty years our college has been a place where questions are welcomed and characters are formed. To every alumnus, lecturer, staff member and student — this celebration belongs to you.",
    dressCode: "Formal · College colours welcome",
    venueName: "The Great Hall, Crestfield University",
    venueAddress: "12 University Road, Ibadan, Oyo State",
    giftInfo: "",
    thankYouMessage:
      "Thank you for celebrating fifty years with us. Here are the moments we will treasure from this golden milestone.",
    events: [
      {
        name: "Founders' Lecture",
        offsetDays: 40,
        start: "10:00",
        end: "12:30",
        venue: "The Great Hall, Crestfield University",
        description: "A lecture on the college's history and its next fifty years.",
        dress: "Smart formal · Academic dress welcome",
      },
      {
        name: "Open Day & Exhibition",
        offsetDays: 40,
        start: "13:00",
        end: "16:30",
        venue: "College Courtyard",
        description: "Archive displays, student work and department open houses.",
        dress: "Smart casual",
      },
      {
        name: "Anniversary Gala Dinner",
        offsetDays: 41,
        start: "18:00",
        end: "22:00",
        venue: "The Heritage Ballroom, Ibadan",
        description: "Dinner, awards, music and dancing with alumni and friends.",
        dress: "Formal · College colours welcome",
      },
    ],
    images: [
      "the stone archway and ivy-covered facade of a historic university building in golden afternoon light, photorealistic photography, vertical composition",
      "a refined corporate gala interior with elegant table settings and warm ambient lighting",
      "a university matriculation ceremony in a grand historic hall, students in black academic gowns and caps standing in rows, warm golden light, photorealistic photography, vertical composition",
      "a modern conference hall with an attentive audience, warm stage lighting, elegant minimal decor",
      "networking at a professional evening event, people talking, warm light",
      "a speaker on stage at a tech conference, engaging audience, professional lighting",
    ],
    extras: {
      institution: "Crestfield College of Arts",
      speakers: [
        { id: "an1", name: "Prof. Biodun Ojo", role: "Founders' Lecture", bio: "Historian of Nigerian higher education and alumnus of the Class of 1984." },
        { id: "an2", name: "Dr. Halima Bello", role: "Alumni Address", bio: "Award-winning author and patron of the college's scholarship fund." },
      ],
      sponsors: ["Crestfield University", "The Heritage Group", "Ibadan Arts Council"],
    },
  },
  "academic-research": {
    title: "Research Week & Exhibition 2026",
    hostName: "School of Postgraduate Studies, Crestfield University",
    tagline: "New questions. New discoveries. Shared.",
    description:
      "A week dedicated to research at Crestfield: presentation tracks, poster sessions, workshops and an open exhibition of the newest work from our postgraduate community.",
    location: "Ibadan, Nigeria",
    story: "",
    message:
      "Research begins with a question and grows through conversation. This week is your invitation to listen, ask and challenge — thank you for being part of it.",
    dressCode: "Smart casual · Comfortable shoes for the exhibition",
    venueName: "Faculty of Science Exhibition Hall",
    venueAddress: "Crestfield University, 12 University Road, Ibadan",
    giftInfo: "",
    thankYouMessage:
      "Thank you to every presenter, supervisor and guest. The work continues — here are some moments from the week.",
    events: [
      {
        name: "Research Presentations",
        offsetDays: 55,
        start: "09:00",
        end: "13:00",
        venue: "Faculty of Science Exhibition Hall",
        description: "Parallel presentation tracks from across the faculties.",
        dress: "Smart casual",
      },
      {
        name: "Poster Exhibition & Workshop",
        offsetDays: 55,
        start: "14:00",
        end: "17:00",
        venue: "Faculty of Science Exhibition Hall",
        description: "Poster sessions and a hands-on workshop on research communication.",
        dress: "Smart casual",
      },
      {
        name: "Doctoral Colloquium",
        offsetDays: 56,
        start: "10:00",
        end: "13:00",
        venue: "Seminar Room B, School of Postgraduate Studies",
        description: "Doctoral candidates present work in progress for peer feedback.",
        dress: "Smart casual",
      },
    ],
    images: [
      "university researchers presenting posters at an academic research exhibition in a bright modern hall, colleagues discussing, photorealistic photography, vertical composition",
      "a panel discussion on a modern stage with large screens, editorial photography",
      "a speaker on stage at a tech conference, engaging audience, professional lighting",
      "a close-up of a conference badge and notebook with soft stage bokeh",
      "a modern conference hall with an attentive audience, warm stage lighting, elegant minimal decor",
      "a keynote lecture at an academic conference, professor speaking at a wooden lectern before a seated audience in a university auditorium, warm stage lighting, photorealistic photography, vertical composition",
    ],
    extras: {
      institution: "Crestfield University",
      speakers: [
        { id: "r1", name: "Dr. Ngozi Balogun", role: "Opening Address — Research with Impact", bio: "Researcher and author on science policy and innovation." },
        { id: "r2", name: "Engr. Musa Danjuma", role: "Workshop — From Paper to Practice", bio: "Engineering researcher and industry liaison." },
        { id: "r3", name: "Dr. Peace Etim", role: "Colloquium Chair", bio: "Coordinator of doctoral studies at Crestfield." },
      ],
    },
  },
  "academic-awards": {
    title: "The Vice-Chancellor's Academic Excellence Awards 2026",
    hostName: "Crestfield University",
    tagline: "Honouring the scholars who raise the bar.",
    description:
      "An evening of recognition celebrating outstanding teaching, research and student achievement across Crestfield University. Join us as we honour this year's award recipients with a formal ceremony and reception.",
    location: "Ibadan, Nigeria",
    story: "",
    message:
      "Excellence is never an accident. Tonight we celebrate the lecturers, researchers and students whose dedication inspires our entire community. Congratulations to every honouree.",
    dressCode: "Formal · Black tie welcome",
    venueName: "The Great Hall, Crestfield University",
    venueAddress: "12 University Road, Ibadan, Oyo State",
    giftInfo: "",
    thankYouMessage:
      "Congratulations once again to all our honourees. Thank you for an unforgettable evening — the photographs are below.",
    events: [
      {
        name: "Awards Ceremony",
        offsetDays: 65,
        start: "17:00",
        end: "19:30",
        venue: "The Great Hall, Crestfield University",
        description: "Presentation of teaching, research and student awards.",
        dress: "Formal · Academic dress welcome",
      },
      {
        name: "Gala Reception",
        offsetDays: 65,
        start: "19:30",
        end: "22:30",
        venue: "The Chancellor's Suite, Crestfield University",
        description: "Dinner, music and celebration with award recipients and guests.",
        dress: "Formal · Black tie welcome",
      },
    ],
    images: [
      "an academic excellence awards ceremony in a university hall, a dean presenting a framed certificate to a smiling scholar on stage, warm golden light, photorealistic photography, vertical composition",
      "an elegant award ceremony stage with golden accents and a glowing spotlight, refined atmosphere",
      "a refined corporate gala interior with elegant table settings and warm ambient lighting",
      "a keynote lecture at an academic conference, professor speaking at a wooden lectern before a seated audience in a university auditorium, warm stage lighting, photorealistic photography, vertical composition",
      "a modern conference hall with an attentive audience, warm stage lighting, elegant minimal decor",
      "networking at a professional evening event, people talking, warm light",
    ],
    extras: {
      institution: "Crestfield University",
      achievements: [
        "Chancellor's Medal for Teaching Excellence",
        "Vice-Chancellor's Prize for Research Innovation",
        "Dean's Award for Student Leadership",
        "Distinguished Alumnus Award",
      ],
      achievementMessage:
        "These awards celebrate the people whose work makes Crestfield a place of genuine excellence.",
      speakers: [
        { id: "aw1", name: "Prof. Folake Adeyemi", role: "Vice-Chancellor's Address", bio: "Vice-Chancellor of Crestfield University." },
        { id: "aw2", name: "Sir Godwin Ede", role: "Chair of Council", bio: "Chairman of the University Council and awards patron." },
      ],
      sponsors: ["Crestfield University", "The Chancellor's Circle", "Northgate Press"],
    },
  },

  /* Student events */
  "student-social": {
    title: "CampusFest 2026",
    hostName: "Crestfield Student Union",
    tagline: "The biggest night of the campus calendar.",
    description:
      "Live music, food stalls, games and an open-air dance floor under the lights. Come through with your friends for the campus social of the year.",
    location: "Ibadan, Nigeria",
    story: "",
    message:
      "CampusFest is our chance to pause, unwind and celebrate the people who make this campus feel like home. Bring your energy — we'll bring the music.",
    dressCode: "Street casual · Comfortable shoes",
    venueName: "The Quadrangle Lawn, Crestfield University",
    venueAddress: "12 University Road, Ibadan, Oyo State",
    giftInfo: "",
    thankYouMessage:
      "Thank you for showing up and showing out! Tag us in your favourite photos — see you next year.",
    events: [
      {
        name: "CampusFest Live",
        offsetDays: 25,
        start: "18:00",
        end: "23:30",
        venue: "The Quadrangle Lawn, Crestfield University",
        description: "Live band, DJ sets, food stalls and an open-air dance floor.",
        dress: "Street casual · Comfortable shoes",
      },
      {
        name: "Chill & Games",
        offsetDays: 26,
        start: "15:00",
        end: "19:00",
        venue: "Student Union Courtyard",
        description: "Lawn games, board games and a chill acoustic session.",
        dress: "Casual",
      },
    ],
    images: [
      "a lively campus social night with students mingling, warm string lights and a live band on an outdoor lawn, photorealistic photography, vertical composition",
      "a lively campus cultural night celebration, students in colourful Nigerian attire dancing under warm string lights, joyful, photorealistic photography, vertical composition",
      "friends dancing at a birthday party, warm evening light, candid joy",
      "a group of friends toasting at a festive birthday dinner, warm lights, joyful",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "a student awards night on a campus stage, golden confetti falling as a smiling student receives a trophy, spotlights, photorealistic photography, vertical composition",
    ],
    extras: { institution: "Crestfield University" },
  },
  "student-awards": {
    title: "Crestfield Student Choice Awards 2026",
    hostName: "Crestfield Student Union",
    tagline: "The night we celebrate the best of us.",
    description:
      "Determined by students, for students — an awards night honouring outstanding clubs, leaders, athletes and creatives across campus. Wear your best and walk the red carpet.",
    location: "Ibadan, Nigeria",
    story: "",
    message:
      "Every nominee on this list has made campus better in their own way. Tonight, we celebrate all of you — and the friends who cheered you on.",
    dressCode: "Black tie optional · Red carpet ready",
    venueName: "Main Auditorium, Crestfield University",
    venueAddress: "12 University Road, Ibadan, Oyo State",
    giftInfo: "",
    thankYouMessage:
      "Congratulations to all our winners and nominees. Thank you for an electric night — the photos are below.",
    events: [
      {
        name: "Red Carpet & Reception",
        offsetDays: 42,
        start: "18:00",
        end: "19:00",
        venue: "Main Auditorium Foyer, Crestfield University",
        description: "Arrivals, photographs and welcome drinks.",
        dress: "Black tie optional · Red carpet ready",
      },
      {
        name: "Awards Show",
        offsetDays: 42,
        start: "19:00",
        end: "22:00",
        venue: "Main Auditorium, Crestfield University",
        description: "Awards presentations, performances and the after-show celebration.",
        dress: "Black tie optional",
      },
    ],
    images: [
      "a student awards night on a campus stage, golden confetti falling as a smiling student receives a trophy, spotlights, photorealistic photography, vertical composition",
      "a group of friends toasting at a festive birthday dinner, warm lights, joyful",
      "friends dancing at a birthday party, warm evening light, candid joy",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "a stylish birthday dessert table with cake, macarons and candles",
      "student association executives in matching branded shirts at an inauguration ceremony on campus, proud and smiling, photorealistic photography, vertical composition",
    ],
    extras: {
      institution: "Crestfield University",
      achievements: [
        "Best Student-Led Initiative",
        "Outstanding Club of the Year",
        "Student Leader of the Year",
        "Creative of the Year",
      ],
      achievementMessage:
        "Every award tonight was voted for by students. Congratulations to all our winners and nominees.",
    },
  },
  "student-cultural-night": {
    title: "Afro Night — Cultural Gala 2026",
    hostName: "Crestfield Cultural Society",
    tagline: "A night of culture, colour and rhythm.",
    description:
      "From drums and dance to fashion, food and spoken word — come celebrate the beauty of our heritage with an unforgettable cultural night on campus.",
    location: "Ibadan, Nigeria",
    story: "",
    message:
      "Our culture is not a museum piece; it is alive in every song, every outfit and every dance. Thank you for bringing it to life with us tonight.",
    dressCode: "Traditional attire or smart elegance · Come in colour",
    venueName: "The Quadrangle Lawn, Crestfield University",
    venueAddress: "12 University Road, Ibadan, Oyo State",
    giftInfo: "",
    thankYouMessage:
      "What a night! Thank you for celebrating with us — relive the colours, the music and the joy below.",
    events: [
      {
        name: "Cultural Showcase",
        offsetDays: 38,
        start: "17:00",
        end: "20:00",
        venue: "The Quadrangle Lawn, Crestfield University",
        description: "Drumming, dance, fashion and spoken word performances.",
        dress: "Traditional attire or smart elegance",
      },
      {
        name: "Afterparty & DJ Set",
        offsetDays: 38,
        start: "20:00",
        end: "23:30",
        venue: "Student Union Courtyard",
        description: "Afrobeats, highlife and amapiano into the night.",
        dress: "Come in colour",
      },
    ],
    images: [
      "a lively campus cultural night celebration, students in colourful Nigerian attire dancing under warm string lights, joyful, photorealistic photography, vertical composition",
      "a lively campus social night with students mingling, warm string lights and a live band on an outdoor lawn, photorealistic photography, vertical composition",
      "friends dancing at a birthday party, warm evening light, candid joy",
      "a group of friends toasting at a festive birthday dinner, warm lights, joyful",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "a student awards night on a campus stage, golden confetti falling as a smiling student receives a trophy, spotlights, photorealistic photography, vertical composition",
    ],
    extras: { institution: "Crestfield University" },
  },
  "student-leadership": {
    title: "Student Leadership & Recognition Night 2026",
    hostName: "Crestfield Student Union",
    tagline: "Shine a light on the people who lead.",
    description:
      "An evening of recognition for the students, executives and volunteers who led with courage and served with heart this session. Formal dinner, awards ceremony and a closing celebration.",
    location: "Ibadan, Nigeria",
    story: "",
    message:
      "Leadership is rarely loud. It is showing up early, staying late and caring enough to do the quiet work. Tonight we turn the spotlight on you.",
    dressCode: "Formal · Black tie welcome",
    venueName: "The Great Hall, Crestfield University",
    venueAddress: "12 University Road, Ibadan, Oyo State",
    giftInfo: "",
    thankYouMessage:
      "To every honouree — thank you for leading by example. Congratulations and enjoy your evening.",
    events: [
      {
        name: "Recognition Dinner",
        offsetDays: 50,
        start: "18:00",
        end: "20:30",
        venue: "The Great Hall, Crestfield University",
        description: "A formal dinner honouring student leaders and volunteers.",
        dress: "Formal · Black tie welcome",
      },
      {
        name: "Awards & Afterparty",
        offsetDays: 50,
        start: "20:30",
        end: "23:30",
        venue: "The Great Hall, Crestfield University",
        description: "Award presentations followed by music and dancing.",
        dress: "Formal · Black tie welcome",
      },
    ],
    images: [
      "a student awards night on a campus stage, golden confetti falling as a smiling student receives a trophy, spotlights, photorealistic photography, vertical composition",
      "student association executives in matching branded shirts at an inauguration ceremony on campus, proud and smiling, photorealistic photography, vertical composition",
      "a group of friends toasting at a festive birthday dinner, warm lights, joyful",
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "a group of alumni in smart attire at a reunion dinner, warm evening light, photorealistic photography, vertical composition",
      "friends dancing at a birthday party, warm evening light, candid joy",
    ],
    extras: {
      institution: "Crestfield University",
      achievements: [
        "Most Outstanding Executive",
        "Community Impact Award",
        "Emerging Leader Award",
        "Volunteer of the Year",
      ],
      achievementMessage:
        "These honours recognise the students who gave their time and heart to campus life this session.",
    },
  },
  "academic-events": DEMO_SEEDS["academic-events"],
  "student-events": DEMO_SEEDS["student-events"],
};

export function buildDemoSite(templateSlug: string): SiteRenderData {
  const template = getTemplate(templateSlug);
  const categorySlug = template.demoCategory;
  const seed = (template.demoOccasion && OCCASION_SEEDS[template.demoOccasion]) || DEMO_SEEDS[categorySlug];
  const settings = defaultSettingsFor(categorySlug, templateSlug);
  settings.privacy.guestUploadsEnabled = true;
  settings.rsvp = { enabled: true, requireEmail: true, allowPlusOnes: true, maxGuests: 4, closed: false };

  const content: SiteContent = {
    ...emptyContent(),
    ...seed.extras,
    title: seed.title,
    hostName: seed.hostName,
    tagline: seed.tagline,
    description: seed.description,
    date: inDays(seed.events[0]?.offsetDays ?? 60),
    location: seed.location,
    heroImage: celebrationImage(seed.images[0], "portrait_4_3"),
    dressCode: seed.dressCode,
    venueName: seed.venueName,
    venueAddress: seed.venueAddress,
    venueUrl: "",
    rsvpNote: "We would love to know if you can join us. Kindly respond before the celebration.",
    giftInfo: seed.giftInfo,
    thankYouMessage: seed.thankYouMessage,
    story: seed.story,
    message: seed.message,
    achievements: seed.extras?.achievements ?? [],
    speakers: seed.extras?.speakers ?? [],
    sponsors: seed.extras?.sponsors ?? [],
  };

  const events: ProjectEvent[] = seed.events.map((event, index) => ({
    id: `demo-event-${index}`,
    project_id: "demo",
    name: event.name,
    event_date: inDays(event.offsetDays),
    start_time: event.start,
    end_time: event.end,
    venue: event.venue,
    address: seed.venueAddress,
    description: event.description,
    dress_code: event.dress,
    image_url: "",
    sort_order: index,
  }));

  const galleryImages = seed.images.slice(1).map((prompt) => celebrationImage(prompt, "portrait_4_3"));
  const makeMedia = (id: string, url: string, albumId: string, order: number, caption: string): MediaWithUrls => ({
    id,
    project_id: "demo",
    owner_id: "demo",
    album_id: albumId,
    kind: "image",
    storage_path: url,
    thumb_path: url,
    caption,
    description: null,
    width: 1200,
    height: 1600,
    size_bytes: 0,
    source: "owner",
    contributor_name: null,
    status: "approved",
    sort_order: order,
    created_at: new Date().toISOString(),
    url,
    thumbUrl: url,
  });

  const highlights: AlbumWithMedia = {
    id: "demo-album-1",
    project_id: "demo",
    owner_id: "demo",
    name: "Highlights",
    description: "Favourite moments from the celebration.",
    visibility: "public",
    sort_order: 0,
    media: galleryImages.slice(0, 3).map((url, i) =>
      makeMedia(`demo-media-${i}`, url, "demo-album-1", i, ["The beginning", "Together", "Celebration"][i] ?? ""),
    ),
  };
  const moments: AlbumWithMedia = {
    id: "demo-album-2",
    project_id: "demo",
    owner_id: "demo",
    name: "More Moments",
    description: "Candid photographs from the day.",
    visibility: "public",
    sort_order: 1,
    media: galleryImages.slice(3, 5).map((url, i) =>
      makeMedia(`demo-media-${i + 3}`, url, "demo-album-2", i, ["Candid joy", "Details"][i] ?? ""),
    ),
  };

  return {
    content,
    settings,
    events,
    albums: [highlights, moments],
    mediaUrls: {},
    slug: undefined,
    occasionName: occasionLabel(categorySlug, template.demoOccasionSlug, null),
    categorySlug,
    isPastEvent: false,
    galleryUnlocked: true,
    mode: "preview",
  };
}
