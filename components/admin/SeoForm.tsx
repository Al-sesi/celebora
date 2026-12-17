"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, INPUT_CLASS, LABEL_CLASS } from "@/components/admin/AdminKit";
import { Notice } from "@/components/editor/ui";
import { updateSeoConfig } from "@/lib/actions/admin-seo";
import type { SeoConfig } from "@/lib/seo-config";

export type LandingDefault = { slug: string; label: string; title: string; description: string };

type Field = {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength: number;
  textarea?: boolean;
};

function FieldRow({ field }: { field: Field }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={LABEL_CLASS}>{field.label}</span>
      {field.textarea ? (
        <textarea
          className={`${INPUT_CLASS} min-h-[76px] resize-y`}
          value={field.value}
          onChange={(event) => field.onChange(event.target.value)}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
          rows={2}
        />
      ) : (
        <input
          className={INPUT_CLASS}
          value={field.value}
          onChange={(event) => field.onChange(event.target.value)}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
        />
      )}
      {field.hint ? <span className="text-[0.74rem] leading-relaxed text-muted">{field.hint}</span> : null}
    </label>
  );
}

export function SeoForm({ initial, landingDefaults }: { initial: SeoConfig; landingDefaults: LandingDefault[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const [homepageTitle, setHomepageTitle] = useState(initial.homepageTitle);
  const [homepageDescription, setHomepageDescription] = useState(initial.homepageDescription);
  const [defaultOgImage, setDefaultOgImage] = useState(initial.defaultOgImage);
  const [organisationName, setOrganisationName] = useState(initial.organisationName);
  const [organisationEmail, setOrganisationEmail] = useState(initial.organisationEmail);
  const [organisationDescription, setOrganisationDescription] = useState(initial.organisationDescription);
  const [organisationLogo, setOrganisationLogo] = useState(initial.organisationLogo);
  const [socialProfiles, setSocialProfiles] = useState(initial.socialProfiles.join("\n"));
  const [googleSiteVerification, setGoogleSiteVerification] = useState(initial.googleSiteVerification);
  const [bingSiteVerification, setBingSiteVerification] = useState(initial.bingSiteVerification);
  const [overrides, setOverrides] = useState<Record<string, { title: string; description: string }>>(() => {
    const next: Record<string, { title: string; description: string }> = {};
    for (const item of landingDefaults) {
      const existing = initial.landingOverrides[item.slug];
      next[item.slug] = { title: existing?.title ?? "", description: existing?.description ?? "" };
    }
    return next;
  });

  function touch() {
    if (notice) setNotice(null);
  }

  function setOverride(slug: string, key: "title" | "description", value: string) {
    setOverrides((prev) => ({ ...prev, [slug]: { ...prev[slug], [key]: value } }));
    touch();
  }

  function save() {
    setNotice(null);
    startTransition(async () => {
      const cleanedOverrides: Record<string, { title: string; description: string }> = {};
      for (const item of landingDefaults) {
        const value = overrides[item.slug];
        if (value && (value.title.trim() || value.description.trim())) {
          cleanedOverrides[item.slug] = { title: value.title.trim(), description: value.description.trim() };
        }
      }
      const result = await updateSeoConfig({
        homepageTitle,
        homepageDescription,
        defaultOgImage,
        organisationName,
        organisationEmail,
        organisationDescription,
        organisationLogo,
        socialProfiles: socialProfiles.split("\n").map((line) => line.trim()).filter(Boolean),
        googleSiteVerification,
        bingSiteVerification,
        landingOverrides: cleanedOverrides,
      });
      if (!result.ok) {
        setNotice({ ok: false, text: result.error });
        return;
      }
      setNotice({ ok: true, text: "SEO settings saved. Public pages will use them on the next render." });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {notice ? <Notice ok={notice.ok} text={notice.text} /> : null}

      <Card
        title="Homepage & social sharing"
        description="Leave a field blank to use the built-in copy. Changes apply to the homepage metadata and the default social preview image."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <FieldRow
            field={{
              label: "Homepage SEO title",
              value: homepageTitle,
              onChange: (v) => {
                setHomepageTitle(v);
                touch();
              },
              placeholder: "Celebora — Your Special Moments Deserve a Beautiful Place",
              maxLength: 70,
              hint: `${homepageTitle.length}/70 characters. Shown as the full browser title and social title for the homepage.`,
            }}
          />
          <FieldRow
            field={{
              label: "Default social sharing image",
              value: defaultOgImage,
              onChange: (v) => {
                setDefaultOgImage(v);
                touch();
              },
              placeholder: "/og/celebora-og.jpg",
              maxLength: 300,
              hint: "Site path or https URL of a 1200 × 630 image used when a page has no image of its own.",
            }}
          />
          <div className="lg:col-span-2">
            <FieldRow
              field={{
                label: "Homepage SEO description",
                value: homepageDescription,
                onChange: (v) => {
                  setHomepageDescription(v);
                  touch();
                },
                placeholder: "Describe Celebora in one or two sentences.",
                maxLength: 180,
                textarea: true,
                hint: `${homepageDescription.length}/180 characters.`,
              }}
            />
          </div>
        </div>
      </Card>

      <Card title="Organisation information" description="Used for Organization structured data, author and publisher details.">
        <div className="grid gap-4 lg:grid-cols-2">
          <FieldRow
            field={{
              label: "Organisation name",
              value: organisationName,
              onChange: (v) => {
                setOrganisationName(v);
                touch();
              },
              maxLength: 80,
            }}
          />
          <FieldRow
            field={{
              label: "Organisation email",
              value: organisationEmail,
              onChange: (v) => {
                setOrganisationEmail(v);
                touch();
              },
              maxLength: 120,
            }}
          />
          <FieldRow
            field={{
              label: "Logo path or URL",
              value: organisationLogo,
              onChange: (v) => {
                setOrganisationLogo(v);
                touch();
              },
              placeholder: "/icon.svg",
              maxLength: 300,
            }}
          />
          <FieldRow
            field={{
              label: "Official social profiles (one https URL per line, optional)",
              value: socialProfiles,
              onChange: (v) => {
                setSocialProfiles(v);
                touch();
              },
              placeholder: "https://www.instagram.com/…",
              maxLength: 1200,
              textarea: true,
              hint: "Only add profiles that are genuinely owned by Celebora. They are listed in Organization sameAs data.",
            }}
          />
          <div className="lg:col-span-2">
            <FieldRow
              field={{
                label: "Organisation description",
                value: organisationDescription,
                onChange: (v) => {
                  setOrganisationDescription(v);
                  touch();
                },
                maxLength: 300,
                textarea: true,
                hint: `${organisationDescription.length}/300 characters.`,
              }}
            />
          </div>
        </div>
      </Card>

      <Card
        title="Search engine verification"
        description="Paste the verification tokens from Google Search Console and Bing Webmaster Tools. The values are rendered as meta tags on the homepage."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <FieldRow
            field={{
              label: "Google Search Console verification code",
              value: googleSiteVerification,
              onChange: (v) => {
                setGoogleSiteVerification(v);
                touch();
              },
              placeholder: "google-site-verification content value",
              maxLength: 120,
              hint: "Use the HTML tag method: copy only the content value.",
            }}
          />
          <FieldRow
            field={{
              label: "Bing Webmaster Tools verification code",
              value: bingSiteVerification,
              onChange: (v) => {
                setBingSiteVerification(v);
                touch();
              },
              placeholder: "msvalidate.01 content value",
              maxLength: 120,
              hint: "HTML meta tag method: copy only the content value.",
            }}
          />
        </div>
      </Card>

      <Card
        title="Landing page SEO"
        description="Optional title and description overrides for the ten public landing pages. Blank fields keep the built-in copy."
      >
        <div className="flex flex-col gap-4">
          {landingDefaults.map((item) => {
            const value = overrides[item.slug] ?? { title: "", description: "" };
            return (
              <div key={item.slug} className="rounded-xl border border-line bg-ivory/50 p-4">
                <p className="text-[0.8rem] font-semibold text-ink">
                  /{item.slug} <span className="font-normal text-muted">· {item.label}</span>
                </p>
                <div className="mt-3 grid gap-3 lg:grid-cols-2">
                  <FieldRow
                    field={{
                      label: "SEO title",
                      value: value.title,
                      onChange: (v) => setOverride(item.slug, "title", v),
                      placeholder: item.title,
                      maxLength: 70,
                    }}
                  />
                  <FieldRow
                    field={{
                      label: "Meta description",
                      value: value.description,
                      onChange: (v) => setOverride(item.slug, "description", v),
                      placeholder: item.description,
                      maxLength: 180,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-charcoal disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save SEO settings"}
        </button>
      </div>
    </div>
  );
}
