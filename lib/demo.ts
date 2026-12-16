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

export function buildDemoSite(templateSlug: string): SiteRenderData {
  const template = getTemplate(templateSlug);
  const categorySlug = template.demoCategory;
  const seed = DEMO_SEEDS[categorySlug];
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
