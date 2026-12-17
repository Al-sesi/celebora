import {
  CUSTOM_SUB_SLUG,
  OTHER_CELEBRATION_ID,
  defaultSubForChoice,
  getCelebrationChoice,
  isValidCelebrationSub,
  resolveOccasionParam,
  type CelebrationChoice,
} from "@/lib/celebrations";
import type { OccasionCategorySlug } from "@/lib/types";

export const CREATE_DRAFT_KEY = "celebora:create-draft";
export const CREATE_PENDING_KEY = "celebora:create-pending-project";
export const CUSTOM_OCCASION_MAX = 60;

export type CreateDraft = {
  template: string;
  occasion: string;
  sub: string;
  custom: string;
  plan: string;
};

export const EMPTY_CREATE_DRAFT: CreateDraft = { template: "", occasion: "", sub: "", custom: "", plan: "" };

export type CreateSelection = {
  template: string;
  category: OccasionCategorySlug;
  occasionSlug: string;
  customOccasion: string;
};

export type PendingProject = {
  id: string;
  template: string;
  category: string;
  sub: string;
  custom: string;
};

type ParamSource = { get(name: string): string | null; has?(name: string): boolean };

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,59}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function cleanSlugParam(value: unknown): string {
  const text = typeof value === "string" ? value.trim().toLowerCase() : "";
  return SLUG_RE.test(text) ? text : "";
}

export function cleanCustomOccasion(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, CUSTOM_OCCASION_MAX);
}

export function occasionIsComplete(choice: CelebrationChoice | null, draft: Pick<CreateDraft, "sub" | "custom">): boolean {
  if (!choice) return false;
  if (choice.id === OTHER_CELEBRATION_ID) return cleanCustomOccasion(draft.custom).length >= 2;
  return isValidCelebrationSub(choice, draft.sub);
}

/** Builds a complete draft from URL params, falling back to a previously stored draft. */
export function resolveDraft(
  params: ParamSource,
  stored?: Partial<CreateDraft> | null,
): { draft: CreateDraft; invalidTemplate: boolean; invalidOccasion: boolean } {
  const draft: CreateDraft = { ...EMPTY_CREATE_DRAFT };
  let invalidTemplate = false;
  let invalidOccasion = false;

  if (stored) {
    const storedChoice = getCelebrationChoice(stored.occasion);
    if (storedChoice) {
      draft.occasion = storedChoice.id;
      draft.sub = isValidCelebrationSub(storedChoice, stored.sub) ? String(stored.sub) : defaultSubForChoice(storedChoice);
      draft.custom = storedChoice.id === OTHER_CELEBRATION_ID ? cleanCustomOccasion(stored.custom) : "";
    }
    draft.template = cleanSlugParam(stored.template);
    draft.plan = cleanSlugParam(stored.plan);
  }

  const has = (name: string) => (typeof params.has === "function" ? params.has(name) : params.get(name) !== null);

  if (has("occasion")) {
    const rawOccasion = params.get("occasion") ?? "";
    const resolved = resolveOccasionParam(rawOccasion);
    if (resolved) {
      const choice = getCelebrationChoice(resolved.choiceId);
      if (choice) {
        draft.occasion = choice.id;
        const paramSub = (params.get("sub") ?? "").trim().toLowerCase();
        const preferred = isValidCelebrationSub(choice, paramSub)
          ? paramSub
          : resolved.sub && isValidCelebrationSub(choice, resolved.sub)
            ? resolved.sub
            : defaultSubForChoice(choice);
        draft.sub = preferred;
        draft.custom =
          choice.id === OTHER_CELEBRATION_ID
            ? cleanCustomOccasion(params.get("custom") ?? draft.custom)
            : "";
      } else {
        invalidOccasion = true;
        draft.occasion = "";
        draft.sub = "";
        draft.custom = "";
      }
    } else if (rawOccasion.trim() !== "") {
      invalidOccasion = true;
      draft.occasion = "";
      draft.sub = "";
      draft.custom = "";
    }
  }

  if (has("template")) {
    const slug = cleanSlugParam(params.get("template"));
    if (slug) {
      draft.template = slug;
    } else {
      draft.template = "";
      invalidTemplate = true;
    }
  }

  if (has("plan")) {
    draft.plan = cleanSlugParam(params.get("plan"));
  }

  return { draft, invalidTemplate, invalidOccasion };
}

export function draftToQuery(draft: CreateDraft): URLSearchParams {
  const query = new URLSearchParams();
  const choice = getCelebrationChoice(draft.occasion);
  if (choice) {
    query.set("occasion", choice.id);
    const sub = isValidCelebrationSub(choice, draft.sub) ? draft.sub : defaultSubForChoice(choice);
    if (choice.id === OTHER_CELEBRATION_ID) {
      const custom = cleanCustomOccasion(draft.custom);
      if (custom) query.set("custom", custom);
    } else if (sub !== choice.defaultSub) {
      query.set("sub", sub);
    }
  }
  const template = cleanSlugParam(draft.template);
  if (template) query.set("template", template);
  const plan = cleanSlugParam(draft.plan);
  if (plan) query.set("plan", plan);
  return query;
}

export function buildCreateHref(pathname: "/create" | "/create/design", draft: CreateDraft): string {
  const query = draftToQuery(draft).toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function selectionFromDraft(draft: CreateDraft): CreateSelection | null {
  const choice = getCelebrationChoice(draft.occasion);
  const template = cleanSlugParam(draft.template);
  if (!choice || !template || !occasionIsComplete(choice, draft)) return null;
  if (choice.id === OTHER_CELEBRATION_ID) {
    return { template, category: choice.category, occasionSlug: CUSTOM_SUB_SLUG, customOccasion: cleanCustomOccasion(draft.custom) };
  }
  const sub = isValidCelebrationSub(choice, draft.sub) ? draft.sub : defaultSubForChoice(choice);
  return { template, category: choice.category, occasionSlug: sub, customOccasion: "" };
}

export function pendingFromSelection(id: string, selection: CreateSelection): PendingProject {
  return {
    id,
    template: selection.template,
    category: selection.category,
    sub: selection.occasionSlug,
    custom: selection.customOccasion,
  };
}

/** True when a previously created draft already matches the current selection. */
export function pendingMatches(pending: PendingProject | null | undefined, selection: CreateSelection | null | undefined): boolean {
  if (!pending || !selection) return false;
  if (!UUID_RE.test(pending.id)) return false;
  return (
    pending.template === selection.template &&
    pending.category === selection.category &&
    pending.sub === selection.occasionSlug &&
    pending.custom === selection.customOccasion
  );
}

/* ---------------------------------------------------------------------------
   Browser storage (session scoped, safe to call in environments without it)
--------------------------------------------------------------------------- */
function sessionStore(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function loadStoredDraft(): Partial<CreateDraft> | null {
  const store = sessionStore();
  if (!store) return null;
  try {
    const raw = store.getItem(CREATE_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      template: typeof parsed.template === "string" ? parsed.template : "",
      occasion: typeof parsed.occasion === "string" ? parsed.occasion : "",
      sub: typeof parsed.sub === "string" ? parsed.sub : "",
      custom: typeof parsed.custom === "string" ? parsed.custom.slice(0, CUSTOM_OCCASION_MAX) : "",
      plan: typeof parsed.plan === "string" ? parsed.plan : "",
    };
  } catch {
    return null;
  }
}

export function saveStoredDraft(draft: CreateDraft): void {
  const store = sessionStore();
  if (!store) return;
  try {
    store.setItem(CREATE_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage can be unavailable (private mode, quota); the URL still carries progress.
  }
}

export function clearStoredDraft(): void {
  const store = sessionStore();
  if (!store) return;
  try {
    store.removeItem(CREATE_DRAFT_KEY);
  } catch {
    // ignore
  }
}

export function loadPendingProject(): PendingProject | null {
  const store = sessionStore();
  if (!store) return null;
  try {
    const raw = store.getItem(CREATE_PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return null;
    const id = typeof parsed.id === "string" ? parsed.id : "";
    if (!UUID_RE.test(id)) return null;
    return {
      id,
      template: typeof parsed.template === "string" ? parsed.template : "",
      category: typeof parsed.category === "string" ? parsed.category : "",
      sub: typeof parsed.sub === "string" ? parsed.sub : "",
      custom: typeof parsed.custom === "string" ? parsed.custom : "",
    };
  } catch {
    return null;
  }
}

export function savePendingProject(pending: PendingProject): void {
  const store = sessionStore();
  if (!store) return;
  try {
    store.setItem(CREATE_PENDING_KEY, JSON.stringify(pending));
  } catch {
    // ignore
  }
}

export function clearPendingProject(): void {
  const store = sessionStore();
  if (!store) return;
  try {
    store.removeItem(CREATE_PENDING_KEY);
  } catch {
    // ignore
  }
}
