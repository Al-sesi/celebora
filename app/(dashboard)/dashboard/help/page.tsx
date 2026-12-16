import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = { title: "Help & Support" };

const TOPICS: { icon: "sparkle" | "palette" | "globe" | "users" | "camera" | "share"; title: string; body: string }[] = [
  {
    icon: "sparkle",
    title: "Building your website",
    body: "Start from Create New, choose the occasion and a template, then fill in your details. Every step saves to your drafts so you can return at any time.",
  },
  {
    icon: "palette",
    title: "Design and content",
    body: "The editor lets you rewrite text, swap photos, change colours and fonts, reorder or hide sections, and manage events and messages. Changes save automatically.",
  },
  {
    icon: "globe",
    title: "Publishing and your link",
    body: "Publishing gives your website a permanent address such as /w/john-and-mary. You can change the address deliberately, or unpublish to take it offline while keeping your work.",
  },
  {
    icon: "users",
    title: "RSVPs and guest list",
    body: "Each website has its own guest dashboard showing confirmations, declines, pending invitations and expected attendees. Export the list as a spreadsheet-ready CSV or close RSVPs when you are ready.",
  },
  {
    icon: "camera",
    title: "Photos, albums and guest uploads",
    body: "Organise photos and videos into albums, choose whether each album is public, and let guests contribute their own shots when guest uploads are turned on. You review every contribution before it appears.",
  },
  {
    icon: "share",
    title: "QR codes and sharing",
    body: "Every published website gets a QR code you can download as PNG or SVG, plus one-tap sharing for WhatsApp, Facebook, Instagram and direct links.",
  },
];

export default function HelpPage() {
  return (
    <div className="flex flex-col gap-8">
      <header>
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-[0.82rem] text-muted transition hover:text-ink">
          <Icon name="arrow-left" size={14} />
          Back to dashboard
        </Link>
        <h1 className="mt-3 font-display text-[2rem] leading-tight text-ink sm:text-[2.35rem]">Help &amp; Support</h1>
        <p className="mt-2 max-w-2xl text-[0.95rem] text-muted">
          Quick answers about building, publishing and sharing your celebration website.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {TOPICS.map((topic) => (
          <article key={topic.title} className="rounded-[1.5rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)]">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-cream text-gold-deep">
              <Icon name={topic.icon} size={18} />
            </span>
            <h2 className="mt-4 font-display text-[1.25rem] leading-tight text-ink">{topic.title}</h2>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">{topic.body}</p>
          </article>
        ))}
      </div>

      <section className="rounded-[1.75rem] border border-line bg-cream/60 p-6 sm:p-8">
        <h2 className="font-display text-[1.45rem] text-ink">Still need a hand?</h2>
        <p className="mt-2 max-w-xl text-[0.92rem] leading-relaxed text-muted">
          Send us a message and we will get back to you. Include your website title so we can find it quickly.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={`mailto:${siteConfig.email}`}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition hover:bg-charcoal"
          >
            <Icon name="mail" size={15} />
            Email support
          </a>
          <a
            href={`tel:${siteConfig.phone.replace(/\s/g, "")}`}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-2.5 text-sm font-medium text-ink transition hover:border-ink"
          >
            <Icon name="phone" size={15} />
            {siteConfig.phone}
          </a>
        </div>
      </section>
    </div>
  );
}
