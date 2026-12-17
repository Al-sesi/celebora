-- Editorial seed content for the blog. All ten articles are inserted as
-- DRAFTS: an admin reviews and publishes each one from Admin -> Blog.
-- Safe to re-run: rows are matched by slug and existing rows are left alone.

insert into public.blog_categories (slug, name, description, sort_order) values
  ('weddings', 'Weddings & Invitations', 'Practical guidance for wedding websites, digital invitations and the guest experience.', 1),
  ('celebrations', 'Parties & Milestones', 'Birthdays, graduations, naming ceremonies and the moments worth gathering for.', 2),
  ('planning', 'Planning & Guest Experience', 'How to share details, collect RSVPs and keep guests informed without the chaos.', 3),
  ('memories', 'Photos & Memories', 'Collecting, organising and preserving the photographs and messages from your celebration.', 4)
on conflict (slug) do nothing;

insert into public.blog_articles
  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)
values (
  'how-to-create-a-wedding-website',
  'How to Create a Wedding Website',
  'A clear, practical walkthrough for building a wedding website you are proud to share — from choosing a design to collecting RSVPs and guest photos.',
  $body$A wedding website has quietly become one of the most useful things a couple can set up. It holds the details guests keep asking for, gives people a simple way to reply, and leaves you with a place to gather photographs after the day. Best of all, it does not need to be complicated. Most couples can finish a website in one evening.

## Start with the guest in mind

Before you open an editor, think about the person opening your link on a phone in the middle of a busy day. They want to know three things quickly: when it is, where it is, and how to reply. Everything else — the story, the photographs, the playlist — is a bonus that makes the site feel like you.

Write those essentials down first: the date, the venue name and address, the time each event begins, and the dress code. Having them ready before you begin makes the rest effortless.

## Step 1: Choose a design that fits your celebration

Browse the [wedding templates](/templates) and pick a starting point. A design like [Aurelia](/template-preview/aurelia) suits a formal white wedding, Rosalie feels romantic and intimate, and Celeste brings a little celestial drama for an evening celebration.

Do not overthink this step. Every design can be personalised: colours, fonts, photographs and section titles are all yours to change. Choose the one that feels closest to the day you are picturing.

## Step 2: Add your story and your people

Your names and date sit at the top of the website, followed by a countdown to the day. Then add your story — how you met, the proposal, what you are looking forward to. A few honest paragraphs are far more moving than a long formal biography.

If you have a photograph you love, use it as the hero image. Guests can see the two of you while they read about the celebration.

## Step 3: Lay out every ceremony and reception

Many weddings have more than one part: the introduction or traditional ceremony, the white wedding, perhaps a dinner or after-party. Add each one as a separate event with its own date, start and end time, venue, address, map link and dress code.

This single section answers most guest questions without a message. A relative travelling from another city can open the website and see exactly where they need to be, and when.

## Step 4: Turn on RSVP

RSVP turns your website from a notice board into a planning tool. Guests confirm attendance, tell you how many people are coming and leave a note. Replies appear in your dashboard, so you are not counting messages across three group chats and a notebook.

Set a reply deadline that gives your caterer or venue enough notice, and mention it in your invitation message. When the deadline passes, you can close RSVPs from the editor.

## Step 5: Give photos a home

Add a gallery to show engagement photos or favourites from your journey. When the day arrives, enable guest uploads so friends can contribute the photos they take — each upload waits for your approval before it appears on the website.

After the wedding, the website becomes a place to return to. Collect the best photographs, download the originals you want to keep, and share the link with anyone who wants to relive the day.

## Step 6: Publish and share one link

Proofread everything on your phone, publish the website and copy your unique link. Share it on WhatsApp, send it by email, or generate a QR code to print on a few cards.

You can keep the website open to anyone with the link, protect it with a password for a more private celebration, or choose whether search engines may list it from the website privacy settings.

## A few finishing touches

- Update your details the moment anything changes and the shared link stays current.
- Keep your website private if your guest list is intimate.
- Check every event's date and time on a phone before sending it out.

Ready to begin? Read [what to include in a wedding website](/blog/what-to-include-in-a-wedding-website) next, or start building at [the wedding website page](/wedding-website).$body$,
  (select id from public.blog_categories where slug = 'weddings'),
  '/images/286ee71d993eb283.webp',
  'A radiant bride and groom smiling together during a golden hour wedding celebration',
  'Celebora Editorial',
  'Celebora Editorial Team',
  'How to Create a Wedding Website (Step by Step)',
  'Learn how to create a wedding website in minutes: choose a design, add your story and schedule, collect RSVPs and share one link with guests.',
  'draft'
)
on conflict (slug) do nothing;

insert into public.blog_articles
  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)
values (
  'what-to-include-in-a-wedding-website',
  'What to Include in a Wedding Website',
  'A practical checklist of the sections that make a wedding website genuinely useful — and the ones you can safely leave out.',
  $body$A wedding website should answer your guests' questions before they have to ask them. The good news is that the list is short. Whether you are building your first website or tidying up one you already have, use this checklist to make sure the essentials are in place.

## The essentials every wedding website needs

### Your names, the date and a countdown

The first screen tells a guest whose wedding it is, when it is happening and how long until the day. A countdown adds anticipation and confirms that the details are current.

### Your story

A short paragraph or two about how you met, the proposal or what you love about each other gives the website warmth. It is the difference between a notice board and a home.

### Every event, with its own details

List each part of the celebration separately. A traditional ceremony, the white wedding and the reception often happen at different times and venues. For each event include:

- Date
- Start and end time
- Venue name and address
- A map link if the venue is easy to find on a map
- Dress code or colours for the occasion

### RSVP with a deadline

Give guests a simple way to reply. A good RSVP asks whether they are attending, how many are in their party, and optionally for a message. Mention a deadline so you can hand accurate numbers to your planner, caterer or venue.

### Venue details and directions

For guests travelling from out of town, a line about parking, nearest landmarks or recommended areas to stay makes a real difference. You do not need to plan their trip, but a little guidance is always appreciated.

## Useful additions that guests notice

### Dress code

"Black tie", "Traditional attire", "Garden formal" — whatever it is, say it clearly. If the families have chosen colours, a small note about the palette helps guests plan their outfits and makes the photographs look even better.

### Gifts

Many couples include a short, gracious note. If you prefer contributions to a cause, a joint gift or a honeymoon fund, say so plainly. If you would rather not mention gifts at all, that is perfectly acceptable too.

### A photo gallery

A gallery of engagement photographs or moments from your relationship gives the website life. Later, you can turn guest uploads on so friends add the pictures they capture on the day.

### A short FAQ

If you find yourself answering the same question repeatedly — "Can I bring my children?", "Is there parking?", "What time does the reception end?" — add it to a small FAQ section. Future guests will read it, and your phone will be quieter.

## What you can leave out

You do not need to publish your relationship history in detail, share private family matters or write a speech. A wedding website works best when it is warm and clear rather than exhaustive. Hide any section you do not need — the website should look like you, not like a form you filled in.

## How to put it together

1. Choose a template on [Celebora](/templates) — Rosalie is a favourite for intimate weddings, Aurelia for a classic luxury feel.
2. Add your names, date, story and event schedule.
3. Turn on RSVP and add your FAQ.
4. Add a gallery and enable guest uploads if you would like photos from friends.
5. Check it on your phone, then publish and share the link.

If you would like a step-by-step walkthrough of the whole process, read [how to create a wedding website](/blog/how-to-create-a-wedding-website). For a closer look at what a finished site can be, open the [wedding website page](/wedding-website) or preview the [Rosalie design](/template-preview/rosalie).$body$,
  (select id from public.blog_categories where slug = 'weddings'),
  '/images/28ee098c90e4418f.webp',
  'An elegant wedding reception table with gold accents, candles and white flowers',
  'Celebora Editorial',
  'Celebora Editorial Team',
  'What to Include in a Wedding Website — Checklist',
  'A complete checklist for a wedding website: names and date, schedule, venues, dress code, RSVP, gifts, photos and privacy.',
  'draft'
)
on conflict (slug) do nothing;

insert into public.blog_articles
  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)
values (
  'how-to-create-an-online-birthday-invitation',
  'How to Create an Online Birthday Invitation',
  'Why an online invitation beats a flyer in every group chat — and how to create one that guests actually reply to, in about fifteen minutes.',
  $body$Birthday invitations have a short life. A flyer gets sent, liked, scrolled past and forgotten — and then you spend the week before the party answering the same questions: what time, what should I wear, can I bring a friend? An online invitation solves all of that in one link, and it takes far less time to make than you might think.

## Why online invitations work better

A digital invitation on a platform like [Celebora](/digital-event-invitations) is a small website. Unlike an image, it can collect replies, show a live countdown and update when plans change. Guests do not need an account or an app; they tap the link and the invitation opens in their browser.

The practical wins are immediate:

- **RSVPs come to you** with names, party sizes and messages instead of scattered replies.
- **The details stay correct** because the link always shows your latest edits.
- **The invitation is never lost** in a group chat — pin it, and it is always there.
- **It costs less than printing** and can be sent the day you finalise the plan.

## Step 1: Pick a design that matches the mood

Think about the person being celebrated. A child's first birthday calls for something bright and cheerful. A milestone 40th might suit warm, grown-up colours. A sweet sixteen can be bold and playful.

On Celebora, [Fête](/template-preview/fete) is playful and bright, Zuri is loud and confident, Soleil glows with warm amber, and Lumen keeps things calm and elegant. Every design can be adjusted, so choose the closest starting point rather than aiming for perfection.

## Step 2: Add the party details

You only need a few facts:

- The guest of honour's name and age, if you want to include it
- The date, start time and, if relevant, end time
- The venue and address
- A short personal message from the host
- Dress code, theme or colours, if there is one

Add a countdown so guests can feel the anticipation building. If the party is a surprise, keep the guest of honour away from the screen until the day.

## Step 3: Turn on RSVP

RSVP is where online invitations save you the most time. Ask guests to confirm attendance and, optionally, how many people are coming. For a seated dinner, you can switch off plus-ones; for a relaxed party, leave them on so friends can bring someone.

The replies are saved in your dashboard. A few days before the party, check the list and give your caterer final numbers.

## Step 4: Add a place for messages and photos

Guests love leaving a birthday wish. Let them add a note with their RSVP, and enable guest uploads so everyone can share the pictures they take at the party. You approve each upload before it appears, which means no surprise picture ever goes public.

After the party, the same website becomes a card from everyone who celebrated — a much nicer souvenir than a scroll through three group chats.

## Step 5: Share it where your guests are

Copy your link and send it wherever the people in your circle actually read messages — usually a family group, a friends' group or by direct message. You can also generate a QR code and place it on the cake table or include it with the invitation.

Here is a simple message you can adapt:

> "You are invited to celebrate Ayo's 30th! All the details and RSVP are here: [your link]. Please reply by Friday so we can plan the table."

A short message plus one link is all it takes. For more ways to spread the word, see [how to share event details with guests using one link](/blog/how-to-share-event-details-with-guests-using-one-link).

## Step 6: Choose how private it should be

Some parties are open to everyone who knows the link; others are invitation-only. If you want only invited guests to see the details, set a password on the website and share it with your guests. You can also turn off search engine listing so the invitation stays out of public search results.

## How long does it take?

Most online birthday invitations are finished in fifteen to thirty minutes. Start with your details written down, choose a design, fill in the sections and publish. Browse the [birthday website page](/birthday-website) or browse [all templates](/templates) to find your starting point.$body$,
  (select id from public.blog_categories where slug = 'celebrations'),
  '/images/f7109faa6732eb94.webp',
  'A birthday table setting with a pastel cake, candles and fresh flowers',
  'Celebora Editorial',
  'Celebora Editorial Team',
  'How to Create an Online Birthday Invitation',
  'Create an online birthday invitation with the party details, RSVP, a countdown and a shared photo wall. A simple guide for any age and any party size.',
  'draft'
)
on conflict (slug) do nothing;

insert into public.blog_articles
  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)
values (
  'best-ways-to-share-wedding-photos-with-guests',
  'Best Ways to Share Wedding Photos With Guests',
  'Compare the realistic options for sharing wedding photos with guests — group chats, social media, cloud folders and a shared gallery — and how to get the good ones in one place.',
  $body$On the morning after a wedding, the photographs are everywhere. Some are with the photographer, some are on a friend's phone, some are already in a group chat where they will be forgotten by the weekend. Sharing wedding photos with guests is not hard because there are no options — it is hard because each option loses something.

Here is an honest look at the common approaches and how to get the best of all of them.

## Option 1: The group chat

It is the easiest option, and the least reliable.

- **The good:** nobody needs a new tool, and reactions are instant.
- **The catch:** messaging apps compress images heavily, threads bury photos within hours, and anyone who leaves the group loses access. Different guests use different apps, so no single group has every picture.

Group chats are great for a few highlights. They are a poor place to keep the memories.

## Option 2: Social media

Posting wedding photos gets them seen, but a feed is a stream, not an archive.

- **The good:** distance is no barrier — relatives abroad see the day in real time.
- **The catch:** posts sink down the feed, privacy settings limit who sees them, and some guests simply do not use social networks. Friends who want to share their own shots must post publicly, which many are not comfortable doing.

## Option 3: A shared cloud folder

For families who live in the same cloud ecosystem, a shared folder works for storage.

- **The good:** full-quality originals and a single place.
- **The catch:** everyone needs the right account, permissions are fiddly to manage, and folders do not give photos any context. There is no RSVP, no schedule, no story — just files.

## Option 4: A shared gallery on your wedding website

This is the approach Celebora is built around. The gallery sits on your [wedding website](/wedding-website) alongside the details guests already use, so there is no second link to lose.

Guests open the gallery from the website link or a QR code on the table. Guest uploads are enabled, so they contribute their photos and videos straight from their phones. Nothing is displayed immediately — each upload waits for your approval in the dashboard, which keeps anything unwanted out of the public gallery.

- **The good:** full-quality files, one link for everyone, no app or account, privacy controls and downloads when you allow them.
- **The catch:** you do need to review the contributions as they come in. In practice, it takes a few minutes a day after the event.

## Tips for getting more — and better — guest photos

**Put the gallery on the tables.** A small card with a QR code and a friendly line — "Share the photos you take tonight" — makes it effortless.

**Ask guests to upload the originals.** Tell them not to send screenshots or downloaded versions from chat apps; the difference in quality is noticeable when you print or zoom.

**Keep albums organised.** Separate the ceremony, the reception and the after-party into albums so browsing is a pleasure rather than a wall of thumbnails. [Read how the memory book works](/digital-event-memory-book) for a simple album structure.

**Download your favourites early.** Enable downloads and save the photos you love before you forget which ones they were.

**Share the link afterwards.** A short thank-you message with the gallery link lets guests relive the night and saves you from sending photos one by one.

## Which approach should you choose?

Many couples end up using two: social media for a quick highlight reel, and a shared gallery for everything else. That combination gives you visibility on the day and a complete, organised collection afterwards.

To see how a shared gallery feels from the guest's side, explore the [event photo sharing page](/event-photo-sharing) or open a live demo such as [Aurelia](/template-preview/aurelia).$body$,
  (select id from public.blog_categories where slug = 'memories'),
  '/images/76e24a068c617613.webp',
  'A bride and groom sharing their first dance under warm string lights as guests watch',
  'Celebora Editorial',
  'Celebora Editorial Team',
  'Best Ways to Share Wedding Photos With Guests',
  'Compare group chats, social media, cloud folders and a shared event gallery — and learn how to collect guest photos in full quality and share them in one link.',
  'draft'
)
on conflict (slug) do nothing;

insert into public.blog_articles
  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)
values (
  'how-to-create-a-digital-wedding-invitation',
  'How to Create a Digital Wedding Invitation',
  'Everything you need to design and send a digital wedding invitation that feels personal, looks beautiful and actually collects replies.',
  $body$A digital wedding invitation is a wedding invitation that lives online. Sent as a link, it opens like a beautiful card on your guest's phone — and unlike a card, it can collect the reply for you, remind guests of the dress code and show directions to every venue.

Here is how to create one that feels personal rather than generic.

## Digital invitation or wedding website?

Many couples think these are two separate things. In practice, a good digital invitation is simply the first few sections of your [wedding website](/wedding-website). The top of the page opens like the invitation itself: your names, the date and an elegant design. As the guest scrolls, the story, schedule, venue details and RSVP unfold naturally.

That means one link does the job of an invitation, an insert card, a map and a reply card at once.

## What to include in a digital wedding invitation

Keep the first screen simple. Guests should see:

- Your names
- The wedding date and a countdown
- A single photograph that sets the tone

Below that, add the details guests need to act on:

- **The celebrations** — introduction or traditional ceremony, white wedding, reception, each with its date, time, venue and dress code
- **Venue details** — address and a map link
- **RSVP** — a reply button with a clear deadline
- **A short note** — a word of welcome or a line from the families

You can add a gift note, an FAQ and a gallery if they fit your celebration. Leave out anything that does not feel like you.

## Choose a design that sounds like your wedding

For a formal celebration, [Aurelia](/template-preview/aurelia) carries a luxury, gilded feel. [Rosalie](/template-preview/rosalie) is soft and romantic, [Celeste](/template-preview/celeste) sparkles for an evening affair, and [Monarch](/template-preview/monarch) brings a regal burgundy and gold look.

Every design can be personalised with your own colours, fonts and photographs. If your day has a clear palette, set it here so the invitation matches the flowers and the stationery.

## Wording that feels right

A digital invitation does not need stiff third-person formality unless you enjoy it. Warm, direct language works beautifully in a phone message:

> "Tolu and Ada are getting married — and we would love you there. All the details, directions and RSVP are on our wedding website."

If you are sending to older relatives or guests who are used to printed cards, mention that the link opens their invitation and that they can reply with one tap.

## When to send it

Send your digital invitation once the essential details are settled — typically two to three months before the day for local guests, and earlier if many of them will travel. Because the link stays live, you can send a reminder closer to the RSVP deadline and update the website if anything changes.

For guests who expect something physical, print a small card with the QR code to your invitation. One scan opens the same page.

## Send it properly

- **Personal messages beat broadcast lists.** A quick line with the link feels like an invitation; a forwarded group message feels like a notice.
- **Share in the family groups** after the personal messages, so the link is easy to find again.
- **Pin or re-share the link** a few days before the RSVP deadline.
- **Track replies from one place** — every RSVP is saved in your dashboard with attendance and party size.

## Privacy and etiquette

Digital does not mean public. You can password-protect the invitation so only invited guests can open it, and turn off search engine listing so it stays out of search results. For a small ceremony, that privacy is often the main reason couples choose a link over a public post.

## Create yours in an evening

1. Go to the [online wedding invitations page](/online-wedding-invitations) or start at [Create](/create).
2. Pick a design and add your names, date and story.
3. Add each ceremony as an event with its own time and venue.
4. Turn on RSVP and set a deadline.
5. Proofread on your phone, publish and send.

For a fuller walkthrough of the website that sits behind your invitation, read [how to create a wedding website](/blog/how-to-create-a-wedding-website).$body$,
  (select id from public.blog_categories where slug = 'weddings'),
  '/images/cb16bf215c1e1f00.webp',
  'A close-up of wedding rings on an invitation card with soft florals',
  'Celebora Editorial',
  'Celebora Editorial Team',
  'How to Create a Digital Wedding Invitation',
  'A practical guide to creating and sending a digital wedding invitation: what to include, wording tips, timing and ways to collect RSVPs.',
  'draft'
)
on conflict (slug) do nothing;

insert into public.blog_articles
  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)
values (
  'how-to-organise-and-preserve-event-memories',
  'How to Organise and Preserve Event Memories',
  'A calm, practical system for collecting photos, messages and keepsakes after a celebration — so the day is still there when you want to return to it.',
  $body$The day itself is loud, fast and full. The memories are quieter. They arrive over the following weeks — a photograph from a cousin, a message from a friend who could not make it, a video someone took during the toast. Without a simple system, most of it slips away.

Here is a practical way to collect, organise and preserve the memories from a celebration.

## 1. Decide where the memories will live

You do not need five tools. Choose one home for everything — photos, videos and messages — and send people there.

A [digital event memory book](/digital-event-memory-book) on a celebration website works well because it is already connected to the event link your guests used. There is nothing new to explain and nothing new to install.

## 2. Capture contributions as they happen

Asking guests for photos after the event rarely works. Ask during it. Put a QR code on the tables or share the upload link in the group chat that evening, and let guests contribute while the celebration is still fresh in their minds.

On Celebora, guest uploads are a real part of the event website: guests send their photos and videos from their phone, and you approve each contribution from your dashboard before it appears. You keep control without slowing anyone down.

## 3. Organise by moment, not by date

Albums are easier to browse when they follow the story of the day. A structure that works for almost any celebration:

- **Before** — preparation, the getting ready, the morning
- **The ceremony** — the vows, the blessing, the main event
- **The reception** — the entrance, the speeches, the first dance
- **The after-party** — the dance floor, the late-night photos
- **Photographs from guests** — optional, an album just for what friends captured

You can make albums public or private, and keep a private gallery behind its own password if you would rather keep the photos to invited guests only.

## 4. Keep the words too

Photographs show the day, but the messages show what it meant. RSVP notes and guest messages from the website stay attached to the celebration, so a year later you can still read what your friend wrote when they confirmed they were coming. If you received cards or gifts with notes, take a quick photograph of each and add it to a keepsake album.

## 5. Download the keepers

Websites are wonderful for browsing, but you should also keep your own copy of the photographs that matter most. Enable downloads, save your favourites to your own storage, and pick one or two images to print. A printed album and a digital memory book do different jobs: one sits on a shelf, the other is always a tap away.

## 6. Share it with the people who were there

When the collection looks complete, send the link to everyone who celebrated with you. A short message works:

> "Thank you for celebrating with us. All the photos and messages from the day are here whenever you want to revisit them: [your link]."

Friends who could not attend also get to see what happened — which is often the sweetest part.

## 7. Let the website keep working

After an event date passes, a Celebora website shifts into a memories experience. Visitors are welcomed back to the highlights, the gallery and the messages. Your website stays online for the hosting period included in your package, so the memories have a permanent address long after the last thank-you message is sent.

## A quick checklist after any celebration

- Enable guest uploads before the event, not after
- Review pending uploads the day after
- Create an album for each part of the event
- Download the photographs you love to your own backup
- Share the finished collection with guests
- Keep the website link somewhere you will find it again

Start with the [event photo sharing page](/event-photo-sharing) or preview the keepsake feel of the [Heirloom design](/template-preview/heirloom).$body$,
  (select id from public.blog_categories where slug = 'memories'),
  '/images/8442969cf646a70c.webp',
  'An older couple toasting with champagne at an elegant anniversary celebration surrounded by soft florals',
  'Celebora Editorial',
  'Celebora Editorial Team',
  'How to Organise and Preserve Event Memories',
  'Learn how to organise and preserve celebration memories: gather guest photos, keep messages, sort albums and build a digital memory book that lasts.',
  'draft'
)
on conflict (slug) do nothing;

insert into public.blog_articles
  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)
values (
  'how-to-create-a-graduation-announcement-website',
  'How to Create a Graduation Announcement Website',
  'Share your graduation news properly — what to include, how to tell family in every city, and how to collect congratulations you can keep.',
  $body$A graduation is a shared achievement. You did the work, but parents, siblings, friends and mentors carried you through it — and they all want to celebrate. A graduation announcement website gives them one clear place to see what you accomplished, when the ceremony is and how to send their congratulations.

## Why a website beats a status update

A message on social media is seen once and disappears. A graduation website stays available, holds real information, and works for relatives who are not on social networks at all.

It also handles the practical side. The convocation date, the venue, a family dinner afterwards and a way to reply all live together — so you are not sending the same details to forty people in different chats.

## What to include

### Your name, institution and course

Put the essentials up front: your name, the institution and the course or programme. Add any honours, distinctions or thesis topic you are proud of.

### The ceremony details

Add the convocation or graduation ceremony as an event with the date, start and end time, venue and address. If the school distributes tickets or limits guests, say so clearly so nobody travels without one.

### Any celebration you are hosting

A family dinner or a small party after the ceremony deserves its own event entry. Guests can then RSVP for both, and you have accurate numbers for the restaurant or hall.

### Your achievements

List the milestones worth remembering: scholarships, awards, projects, societies, placements. If your template includes an achievements section, this is where it belongs.

### A message of thanks

Write a short note to the people who supported you. Parents and mentors read these more than once.

## Pick a design you will be glad to share

Graduations deserve something proud and timeless rather than childish. [Laurel](/template-preview/laurel) is an elegant graduation design with room for achievements and a timeline. Heirloom brings a classic, keepsake feel for a secondary school result or a doctoral completion, Lumen keeps things modern and uncluttered, and Verve is bold and editorial for a contemporary graduation.

Browse [all templates](/templates) to compare them side by side.

## Collect congratulations from family

Guests can leave messages on the website when they RSVP. Parents, aunties, lecturers and old classmates can write something you will keep long after the ceremony.

If you are hosting a celebration, enable guest uploads so the photographs everyone takes end up in one gallery instead of scattered across phones. You approve each photo before it appears.

## Share it the right way

Send the link directly to family members first, especially older relatives who will be glad to see a proper page. Then share it with friends and on your class groups.

For a printed announcement card or a party invitation, add a QR code that opens the website. For a simpler, cheaper option, a single link in the family group works beautifully.

## Privacy for a personal milestone

Some graduations are public news, others are shared with family only. Turn on a password if you would rather only invited people could open the page, and switch off search engine listing so it will not appear in search results.

## Build it in a few minutes

1. Start at the [graduation website page](/graduation-website) or go straight to [Create](/create).
2. Choose a design and add your name, institution and course.
3. Add the ceremony and any family celebration as events.
4. Write your thanks and turn on messages and RSVP.
5. Publish and share the link with everyone who helped you get there.

You may also enjoy [why every celebration deserves a personalised website](/blog/why-every-celebration-deserves-a-personalised-website).$body$,
  (select id from public.blog_categories where slug = 'celebrations'),
  '/images/087bc68a4a327547.webp',
  'A graduation cap with tassel beside flowers in soft editorial light',
  'Celebora Editorial',
  'Celebora Editorial Team',
  'How to Create a Graduation Announcement Website',
  'Create a graduation announcement website with your course, achievements and ceremony details, and collect messages and photos from family and friends.',
  'draft'
)
on conflict (slug) do nothing;

insert into public.blog_articles
  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)
values (
  'why-every-celebration-deserves-a-personalised-website',
  'Why Every Celebration Deserves a Personalised Website',
  'From first birthdays to fiftieth anniversaries, a small dedicated website answers questions, gathers replies and keeps the day alive. Here is why it is worth the hour it takes.',
  $body$Think about the last celebration you attended. Somewhere in your phone there is a flyer for it, or a message with the venue, or a screenshot of a group chat. Maybe you replied, maybe you did not. Now think about how much easier the host's life would have been with one page that held all of it.

That is the case for a personalised celebration website. It is not about being online for its own sake. It is about making the celebration easier to run, easier to attend and harder to forget.

## One link replaces a dozen messages

Every celebration has details that keep changing and questions that keep repeating: what time, where exactly, what should I wear, can I bring someone, is there a gift list, where do I park?

A celebration website answers all of them in one place. The host shares a single link, and guests can return to it whenever they need. When a detail changes, the link is updated and nobody is left with old information.

## Guests reply, and replies become decisions

On a website, RSVP is simple. A guest taps the link, confirms attendance, adds their party size and sends a message. The host sees a clean list instead of counting hearts on a flyer.

Those numbers matter. They decide seating, catering, favours and whether a room is big enough. A reply list collected over a week is worth more than a last-minute scramble.

## Every occasion has its own shape

A wedding needs a schedule with multiple ceremonies and dress codes. A birthday needs a playful invitation and a photo wall. A graduation needs room for achievements. A naming ceremony needs warmth and a gentle privacy setting. A corporate event needs speakers and sponsors.

On Celebora, each occasion comes with its own content fields and section defaults, so the website fits the event instead of forcing every celebration into the same form. Explore [all occasions](/occasions) to see what fits yours.

## It becomes the memory of the day

A printed card is read once. A website can keep growing. Add a gallery before the event, enable guest uploads on the day, and after the celebration it becomes a digital memory book — photographs, messages and the story all in one place.

Because the website stays online for the hosting period in your package, it is something to return to on anniversaries.

## It takes less time than you think

The biggest worry is time. In practice, building a celebration website is often quicker than designing a flyer from scratch:

1. Pick a design from the [template catalogue](/templates).
2. Fill in the details you already know.
3. Turn on RSVP and, if you want, guest photos.
4. Publish and share the link.

Most people finish the first version in one evening, then refine it over a week. A personalised website also costs less than most people expect; current packages and one-time prices are always shown on the [pricing page](/pricing).

## A few occasions that benefit the most

- **Weddings and engagements** — multiple events, out-of-town guests and RSVPs make a [wedding website](/wedding-website) almost essential.
- **Birthdays and milestones** — an [online birthday invitation](/birthday-website) that collects replies and wishes.
- **Naming ceremonies and dedications** — a warm, private page for family near and far.
- **Graduations** — a proud announcement that family can share.
- **Corporate and formal events** — a [professional event website](/event-website) with schedule and speakers.

## Start small, then let it grow

You do not need every section on day one. Publish the essentials, send the link, and add photos and messages as the celebration approaches. Learn more about the platform on the [celebration website builder page](/celebration-website-builder) or start creating at [Create](/create).$body$,
  (select id from public.blog_categories where slug = 'planning'),
  '/images/932567551edcccd8.webp',
  'A warm celebration gathering with friends and family in an elegant softly lit venue',
  'Celebora Editorial',
  'Celebora Editorial Team',
  'Why Every Celebration Deserves a Personalised Website',
  'Discover why a personalised celebration website is worth it for weddings, birthdays, naming ceremonies, graduations and events — and how to get started.',
  'draft'
)
on conflict (slug) do nothing;

insert into public.blog_articles
  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)
values (
  'how-to-share-event-details-with-guests-using-one-link',
  'How to Share Event Details With Guests Using One Link',
  'A practical guide to sending event details without the chaos — what to put in your message, how to use a QR code and when to send reminders.',
  $body$Sharing event details used to mean printing directions on the back of a card. Today it means typing a long message with the date, the time, the venue, the dress code and a disclaimer that the address is clickable on a map. Then someone asks for the address again.

There is a calmer way: put all the details on one page and share a single link. Here is how to do it well.

## Why one link works better

A link is short enough to send in a message, easy to forward and always up to date. It also gives you somewhere to send people for everything else — RSVP, the schedule, the gallery — without writing it all out each time.

A well-made link page on [Celebora](/digital-event-invitations) is more than a block of text. It shows a countdown, lists each part of the event, offers a map link and lets guests reply in one tap.

## What to put on the page

Before you share the link, make sure the page answers the basics:

- What the event is and who it is for
- The date, start time and end time
- The venue name, full address and a map link
- A simple schedule if there is more than one moment
- Dress code or theme
- How to RSVP, with a deadline

Anything else — gifts, parking, a note about children — can live on the page too. The goal is that no guest has to ask a follow-up question.

## A message template that works

Keep the message short. People skim, and the link does the rest.

> "You are invited to our celebration on Saturday, 14 March. All the details and RSVP are here: [your link]. Please reply by 7 March."

For a family group, a slightly warmer version works well:

> "Dear family, we cannot wait to celebrate with you. Everything you need — time, venue, dress code and RSVP — is on our website: [your link]."

Then add one sentence after the link about the deadline. That is it.

## Use QR codes where people gather

A QR code turns any printed item into your link. Good places to use one:

- The invitation card or party flyer
- Table cards at the celebration
- A poster at a corporate event check-in
- A classroom or office noticeboard for a graduation party

On Celebora, every website has a QR code generated from its link. Print it once and guests can open the page in a second.

## When to send, and what to send when

**Save the date:** as soon as the date is confirmed, even if the venue is not. The page can be updated later.

**The invitation:** once the essentials are settled, with the RSVP deadline.

**The reminder:** a few days before the deadline. Re-share the same link — no new message needed.

**The day before:** a short "see you tomorrow" note with the link for directions.

**Afterwards:** the same link for the photos and a thank-you.

Because the link never changes, every reminder is just a nudge back to the same place.

## Common mistakes to avoid

- **Sending a screenshot of the details** instead of the link — screenshots cannot be updated and cannot collect replies.
- **Scattering different links** for details, RSVP and photos.
- **Forgetting a deadline.** Guests are more likely to reply when they know the date.
- **Making it hard to find again.** Pin the link in the group chat or name the chat after it.

## Build the page first

Creating the page takes less time than composing the long message it replaces. Go to [Celebora](/create), pick a design, fill in your details and publish. If you are still deciding whether it is worth it, read [why every celebration deserves a personalised website](/blog/why-every-celebration-deserves-a-personalised-website).$body$,
  (select id from public.blog_categories where slug = 'planning'),
  '/images/4d4fa0905d29b071.webp',
  'Guests talking and networking at a warmly lit evening celebration',
  'Celebora Editorial',
  'Celebora Editorial Team',
  'How to Share Event Details With Guests Using One Link',
  'Share event details with guests using one link: what to include, message templates for WhatsApp and email, QR codes for print and reminders that work.',
  'draft'
)
on conflict (slug) do nothing;

insert into public.blog_articles
  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)
values (
  'how-to-create-a-naming-ceremony-invitation-website',
  'How to Create a Naming Ceremony Invitation Website',
  'How to create a gentle, private naming ceremony or baby dedication website — what to include, how to share it with older relatives and the privacy settings to choose.',
  $body$A naming ceremony is one of the sweetest gatherings a family has. A new name is presented to the people who will love and guide the child for a lifetime. The invitation should feel like that — warm, personal and shared with care.

A naming ceremony website gives the announcement a proper home. It introduces the baby, shares the ceremony details, collects replies and keeps the blessings and first photographs together.

## Why a website suits a naming ceremony

A baby's ceremony usually brings together people spread across different cities and time zones. A single link lets you share the news in one go, without forgetting anyone or repeating details for a week.

It also gives relatives who cannot travel a way to take part. They can read the baby's name, watch the date approach and leave a blessing from wherever they are.

## What to include

### The baby's name and the family

Start with the name — and its meaning if you would like to share it. Add the parents' names and the immediate family. If you are using a design like Rosalie or Lumen, this will sit beautifully on the first screen.

### A short welcome message

A few warm lines about how you feel and how much this day means to your family. Keep it simple and personal.

### The ceremony details

Add the date, start and end time, the venue and the full address. If there is a second event — a reception or thanksgiving — add that as its own entry. Mention any dress or colour ideas for the family, especially if photographs are being planned.

### RSVP, so you know who is coming

Guests confirm attendance and party size. For a ceremony with a sit-down meal or limited seats, this is essential. You can also publish a message alongside the RSVP for grandparents and friends who cannot attend.

### Gift and thank-you notes

Many families include a gentle note about gifts. Whether you suggest a keepsake, a book for the baby's library or simply their presence, a short note removes any awkwardness.

### A place for photographs

Enable guest uploads so family members can share pictures from the day. You approve each photo before it appears. After the ceremony, the website becomes a small album of the baby's first celebration.

## Choose a design that feels tender

Soft florals, warm neutrals and heritage colours suit the occasion. [Rosalie](/template-preview/rosalie) is romantic and gentle, Adaeze brings a traditional African heritage feel, Lumen is calm and modern, and Heirloom has a classic, keepsake quality. See more on the [naming ceremony website page](/naming-ceremony-website) and browse [all templates](/templates).

## Share it with every generation

Older relatives often receive links through the family group. Make it easy:

- Send the link to parents and grandparents personally, with a line saying the link opens the invitation.
- Use one clear link in the family groups rather than several different messages.
- Print a small card with a QR code if you are handing out anything physical.

## Privacy that suits a baby

You will probably want this one kept within the family. Celebora gives you the controls to do that without losing any functionality:

1. **Password-protect the website** so only people with the password can open it.
2. **Turn off search engine listing** so the page does not appear in Google or other search results — the link and password keep working exactly as before.
3. **Choose gallery access** — public, or private with its own password.
4. **Keep guest uploads on or off** depending on how many people you want contributing photos.

None of these settings changes the link itself or removes any photos; they simply decide who can see the website.

## Create it in a few minutes

1. Choose the naming ceremony occasion at [Create](/create).
2. Pick a soft design and add the baby's name and your welcome message.
3. Add the ceremony and any reception as events.
4. Turn on RSVP and write your note about gifts.
5. Set a password if you want a private celebration.
6. Publish and share the link with your family.

If you are also planning a larger celebration later, you may like [why every celebration deserves a personalised website](/blog/why-every-celebration-deserves-a-personalised-website).$body$,
  (select id from public.blog_categories where slug = 'celebrations'),
  '/images/d9ef1b9b0eff1f86.webp',
  'A gentle baby naming ceremony scene in soft neutral tones with delicate flowers and warm light',
  'Celebora Editorial',
  'Celebora Editorial Team',
  'How to Create a Naming Ceremony Invitation Website',
  'Create a naming ceremony or baby dedication invitation website: share the baby''s name, ceremony details, RSVP and blessings in one private, tender link.',
  'draft'
)
on conflict (slug) do nothing;
