import { Suspense } from "react";
import { connection } from "next/server";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { formatDurationDays, formatStorageAllowance, priceLabelFor, type Package } from "@/lib/packages";
import { listPublicPackages } from "@/lib/packages-server";

type ComparisonRow = {
  label: string;
  value: (pkg: Package) => string;
  included?: (pkg: Package) => boolean;
  highlight?: boolean;
};

function comparisonRows(): ComparisonRow[] {
  return [
    {
      label: "Storage allowance",
      value: (pkg) => formatStorageAllowance(pkg.storage_limit_bytes),
      highlight: true,
    },
    {
      label: "Website online for",
      value: (pkg) => formatDurationDays(pkg.hosting_duration_days) || "—",
    },
    {
      label: "Designs to choose from",
      value: (pkg) => (pkg.max_templates > 0 ? `Up to ${pkg.max_templates}` : "Every design"),
    },
    {
      label: "Photos per gallery",
      value: (pkg) => pkg.gallery_limit.toLocaleString("en-GB"),
    },
    {
      label: "Videos per gallery",
      value: (pkg) => (pkg.video_limit > 0 ? `Up to ${pkg.video_limit}` : "Not included"),
      included: (pkg) => pkg.video_limit > 0,
    },
    {
      label: "Schedule events",
      value: (pkg) => `Up to ${pkg.max_events}`,
    },
    {
      label: "RSVP & guest messages",
      value: (pkg) => (pkg.rsvp_enabled ? "Included" : "Not included"),
      included: (pkg) => pkg.rsvp_enabled,
    },
    {
      label: "Guest photo & video uploads",
      value: (pkg) => (pkg.guest_uploads_enabled ? "Included" : "Not included"),
      included: (pkg) => pkg.guest_uploads_enabled,
    },
    {
      label: "Custom domain",
      value: (pkg) => (pkg.custom_domain_enabled ? "Included" : "Not included"),
      included: (pkg) => pkg.custom_domain_enabled,
    },
    {
      label: "Package price",
      value: (pkg) => priceLabelFor(pkg),
      highlight: true,
    },
  ];
}

export function PackageComparison() {
  return (
    <section id="compare" className="relative bg-white py-16 lg:py-24">
      <Container>
        <Suspense fallback={<ComparisonSkeleton />}>
          <ComparisonContent />
        </Suspense>
      </Container>
    </section>
  );
}

function ComparisonSkeleton() {
  return (
    <div aria-hidden>
      <div className="mx-auto h-5 w-28 animate-pulse rounded-full bg-cream" />
      <div className="mx-auto mt-5 h-10 w-2/3 max-w-xl animate-pulse rounded-full bg-cream" />
      <div className="mx-auto mt-12 h-[420px] max-w-5xl animate-pulse rounded-[1.75rem] bg-cream/60" />
    </div>
  );
}

async function ComparisonContent() {
  await connection();
  const packages = await listPublicPackages();
  if (packages.length === 0) return null;
  const rows = comparisonRows();

  return (
    <>
      <SectionHeading
        eyebrow="Compare"
        eyebrowIcon="layers"
        title="Compare packages side by side."
        description="Every allowance below comes straight from the packages on sale today — including the storage included with each one."
      />
      <div className="mx-auto mt-12 max-w-5xl overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-[var(--shadow-soft)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <caption className="sr-only">Package comparison</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="w-[34%] px-5 py-5 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted sm:px-7">
                  Included
                </th>
                {packages.map((pkg) => (
                  <th key={pkg.id} scope="col" className={`px-5 py-5 align-bottom sm:px-7 ${pkg.featured ? "bg-cream/60" : ""}`}>
                    <span className="block font-display text-[1.3rem] leading-tight text-ink">{pkg.name}</span>
                    {pkg.featured ? (
                      <span className="mt-1.5 inline-flex rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.14em] text-ink">
                        Recommended
                      </span>
                    ) : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-line/70 last:border-0">
                  <th scope="row" className="px-5 py-4 text-[0.84rem] font-medium text-charcoal sm:px-7">
                    {row.label}
                  </th>
                  {packages.map((pkg) => {
                    const included = row.included ? row.included(pkg) : null;
                    return (
                      <td
                        key={pkg.id}
                        className={`px-5 py-4 align-top sm:px-7 ${pkg.featured ? "bg-cream/40" : ""} ${
                          row.highlight ? "font-display text-[1.15rem] leading-snug text-ink" : "text-[0.86rem] text-charcoal/85"
                        }`}
                      >
                        {row.included ? (
                          <span className={`inline-flex items-center gap-2 ${included ? "text-ink" : "text-muted"}`}>
                            <span
                              className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                                included ? "bg-blush-soft text-gold-deep" : "bg-cream text-muted"
                              }`}
                            >
                              <Icon name={included ? "check" : "close"} size={11} />
                            </span>
                            {row.value(pkg)}
                          </span>
                        ) : (
                          row.value(pkg)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mx-auto mt-5 max-w-2xl text-center text-[0.8rem] leading-relaxed text-muted">
        Storage is shared across everything you upload for your account — gallery photos and videos, covers, event photos, your profile photo and
        approved guest uploads.
      </p>
    </>
  );
}
