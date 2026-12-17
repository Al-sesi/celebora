"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/admin/AdminKit";
import { Notice, Toggle } from "@/components/editor/ui";
import { updateRobotsSettings } from "@/lib/actions/admin-seo";
import { AI_SEARCH_CRAWLERS, MODEL_TRAINING_CRAWLERS, PRIVATE_ROBOT_PATHS } from "@/lib/seo-config";

export type RobotsSwitches = {
  allowSearchCrawlers: boolean;
  allowAiSearchCrawlers: boolean;
  allowModelTrainingCrawlers: boolean;
  allowCelebrationIndexing: boolean;
};

export function RobotsForm({ initial, canEdit }: { initial: RobotsSwitches; canEdit: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [state, setState] = useState<RobotsSwitches>(initial);

  function set<K extends keyof RobotsSwitches>(key: K, value: RobotsSwitches[K]) {
    setState((prev) => ({ ...prev, [key]: value }));
    if (notice) setNotice(null);
  }

  function save() {
    setNotice(null);
    startTransition(async () => {
      const result = await updateRobotsSettings({ ...state });
      if (!result.ok) {
        setNotice({ ok: false, text: result.error });
        return;
      }
      setNotice({ ok: true, text: "Robots and indexing settings saved. robots.txt and the sitemap update immediately." });
      router.refresh();
    });
  }

  return (
    <Card
      title="Crawlers, robots.txt & website indexing"
      description="Search visibility and model-training permission are separate switches. robots.txt is generated from these settings — free-form editing is deliberately not allowed."
    >
      <div className="flex flex-col gap-4">
        {notice ? <Notice ok={notice.ok} text={notice.text} /> : null}
        {!canEdit ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[0.82rem] leading-relaxed text-amber-900">
            Crawler switches can only be changed by a super admin. You can review the current policy below.
          </p>
        ) : null}

        <Toggle
          checked={state.allowSearchCrawlers}
          onChange={(next) => set("allowSearchCrawlers", next)}
          disabled={!canEdit}
          label="Allow search engines to crawl public pages"
          hint="Master switch for robots.txt. When off, every crawler is disallowed and published celebration websites are marked noindex."
        />
        <Toggle
          checked={state.allowAiSearchCrawlers}
          onChange={(next) => set("allowAiSearchCrawlers", next)}
          disabled={!canEdit || !state.allowSearchCrawlers}
          label="Allow AI search crawlers (search visibility only)"
          hint={`Explicitly allows ${AI_SEARCH_CRAWLERS.join(", ")}. These crawlers power AI search answers and citations; they are not the model-training crawlers.`}
        />
        <Toggle
          checked={state.allowModelTrainingCrawlers}
          onChange={(next) => set("allowModelTrainingCrawlers", next)}
          disabled={!canEdit || !state.allowSearchCrawlers}
          label="Allow model-training crawlers (content-use permission)"
          hint={`Off by default. ${MODEL_TRAINING_CRAWLERS.join(", ")} collect content for AI model training, which is a separate decision from search visibility.`}
        />
        <Toggle
          checked={state.allowCelebrationIndexing}
          onChange={(next) => set("allowCelebrationIndexing", next)}
          disabled={!canEdit}
          label="List published celebration websites in the sitemap"
          hint="Global switch for /w/ websites. Each owner can still opt their own website out from the editor; password-protected and draft websites are never listed."
        />

        <div className="rounded-xl border border-line bg-ivory/60 px-4 py-3 text-[0.78rem] leading-relaxed text-muted">
          <p className="font-medium text-charcoal">Always disallowed, regardless of these settings:</p>
          <p className="mt-1 font-mono text-[0.74rem]">{PRIVATE_ROBOT_PATHS.join(", ")}</p>
          <p className="mt-2">
            CSS, JavaScript and image assets are never blocked. Private celebration websites and dashboards also send a
            noindex robots meta tag as a second layer of protection.
          </p>
        </div>

        {canEdit ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={save}
              disabled={pending}
              className="rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-charcoal disabled:opacity-50"
            >
              {pending ? "Saving…" : "Save robots & indexing settings"}
            </button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
