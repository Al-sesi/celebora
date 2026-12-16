"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { inputClass, MiniButton, Panel } from "@/components/editor/ui";
import {
  BUILTIN_SECTION_IDS,
  SECTION_META,
  defaultSectionTitle,
  getCustomSection,
  isCustomSectionRef,
  sectionTitle,
  type BuiltinSectionId,
} from "@/lib/sections";
import type { SiteSettings } from "@/lib/types";

export function SectionsTab({
  settings,
  categorySlug,
  onChange,
}: {
  settings: SiteSettings;
  categorySlug: string;
  onChange: (next: SiteSettings) => void;
}) {
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [adding, setAdding] = useState(false);

  const order = settings.sectionOrder ?? [];
  const hidden = new Set(settings.hiddenSections ?? []);
  const availableBuiltins = BUILTIN_SECTION_IDS.filter((id) => !order.includes(id));

  function updateOrder(nextOrder: string[]) {
    onChange({ ...settings, sectionOrder: nextOrder });
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    updateOrder(next);
  }

  function toggleHidden(ref: string) {
    const next = new Set(hidden);
    if (next.has(ref)) next.delete(ref);
    else next.add(ref);
    onChange({ ...settings, hiddenSections: Array.from(next) });
  }

  function setTitle(ref: string, value: string) {
    const titles = { ...(settings.sectionTitles ?? {}) };
    if (value.trim()) titles[ref] = value.slice(0, 80);
    else delete titles[ref];
    onChange({ ...settings, sectionTitles: titles });
  }

  function addBuiltin(id: BuiltinSectionId) {
    updateOrder([...order, id]);
  }

  function addCustom() {
    const title = newTitle.trim();
    if (!title) return;
    const id = `c${Math.random().toString(36).slice(2, 8)}`;
    const ref = `custom:${id}`;
    onChange({
      ...settings,
      customSections: [...settings.customSections, { id, title: title.slice(0, 80), body: newBody.trim().slice(0, 4000) }],
      sectionOrder: [...order, ref],
    });
    setNewTitle("");
    setNewBody("");
    setAdding(false);
  }

  function updateCustom(id: string, patch: { title?: string; body?: string }) {
    onChange({
      ...settings,
      customSections: settings.customSections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  }

  function deleteCustom(id: string) {
    const ref = `custom:${id}`;
    const nextHidden = new Set(hidden);
    nextHidden.delete(ref);
    const titles = { ...(settings.sectionTitles ?? {}) };
    delete titles[ref];
    onChange({
      ...settings,
      customSections: settings.customSections.filter((s) => s.id !== id),
      sectionOrder: order.filter((r) => r !== ref),
      hiddenSections: Array.from(nextHidden),
      sectionTitles: titles,
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title="Page sections"
        description="Reorder, rename or hide sections. Changes appear in the preview straight away."
      >
        <ul className="flex flex-col gap-2.5">
          {order.map((ref, index) => {
            const custom = isCustomSectionRef(ref) ? getCustomSection(settings, ref) : undefined;
            if (isCustomSectionRef(ref) && !custom) return null;
            const builtin = !isCustomSectionRef(ref) && ref in SECTION_META ? (ref as BuiltinSectionId) : null;
            const meta = builtin ? SECTION_META[builtin] : null;
            const isHidden = hidden.has(ref);
            const fallbackTitle = isCustomSectionRef(ref)
              ? custom?.title || "Custom section"
              : builtin
                ? defaultSectionTitle(categorySlug, builtin)
                : "Section";

            return (
              <li
                key={ref}
                className={`rounded-2xl border p-3.5 transition ${isHidden ? "border-dashed border-line bg-cream/40 opacity-70" : "border-line bg-white"}`}
              >
                <div className="flex items-start gap-3">
                  {meta ? (
                    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream text-gold-deep">
                      <Icon name={meta.icon} size={15} />
                    </span>
                  ) : (
                    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blush-soft text-gold-deep">
                      <Icon name="layers" size={15} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[0.88rem] font-medium text-ink">
                        {meta?.label ?? "Custom section"}
                        {isHidden ? <span className="ml-2 text-[0.68rem] font-normal uppercase tracking-[0.12em] text-muted">Hidden</span> : null}
                      </p>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Move section up"
                          onClick={() => move(index, -1)}
                          disabled={index === 0}
                          className="grid h-7 w-7 place-items-center rounded-full border border-line text-muted transition hover:border-ink hover:text-ink disabled:opacity-30"
                        >
                          <Icon name="arrow-up" size={13} />
                        </button>
                        <button
                          type="button"
                          aria-label="Move section down"
                          onClick={() => move(index, 1)}
                          disabled={index === order.length - 1}
                          className="grid h-7 w-7 place-items-center rounded-full border border-line text-muted transition hover:border-ink hover:text-ink disabled:opacity-30"
                        >
                          <Icon name="arrow-down" size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleHidden(ref)}
                          title={isHidden ? "Show section" : "Hide section"}
                          aria-label={isHidden ? "Show section" : "Hide section"}
                          className="grid h-7 w-7 place-items-center rounded-full border border-line text-muted transition hover:border-ink hover:text-ink"
                        >
                          <Icon name={isHidden ? "eye-off" : "eye"} size={13} />
                        </button>
                        {custom ? (
                          <button
                            type="button"
                            onClick={() => deleteCustom(custom.id)}
                            title="Delete custom section"
                            aria-label="Delete custom section"
                            className="grid h-7 w-7 place-items-center rounded-full border border-line text-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                          >
                            <Icon name="trash" size={13} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                    {meta ? <p className="mt-0.5 text-[0.77rem] text-muted">{meta.description}</p> : null}

                    <div className="mt-2.5">
                      <input
                        className={`${inputClass} py-2 text-[0.82rem]`}
                        value={settings.sectionTitles?.[ref] ?? ""}
                        placeholder={`Heading: ${fallbackTitle}`}
                        onChange={(e) => setTitle(ref, e.target.value)}
                        aria-label={`Heading for ${meta?.label ?? "custom section"}`}
                      />
                    </div>

                    {custom ? (
                      <textarea
                        rows={3}
                        className={`${inputClass} mt-2 resize-y text-[0.82rem]`}
                        value={custom.body}
                        placeholder="Write the content for this section…"
                        onChange={(e) => updateCustom(custom.id, { body: e.target.value })}
                        aria-label="Custom section content"
                      />
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Add a section">
        {availableBuiltins.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {availableBuiltins.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => addBuiltin(id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[0.78rem] font-medium text-ink transition hover:border-gold"
              >
                <Icon name="plus" size={13} />
                {SECTION_META[id].label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-[0.82rem] text-muted">Every built-in section is already on your page.</p>
        )}

        <div className="mt-4 border-t border-line pt-4">
          {adding ? (
            <div className="flex flex-col gap-3">
              <input
                className={inputClass}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Section heading, e.g. Directions & Parking"
                maxLength={80}
                autoFocus
              />
              <textarea
                rows={4}
                className={`${inputClass} resize-y`}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Section content…"
              />
              <div className="flex flex-wrap gap-2">
                <MiniButton tone="ink" onClick={addCustom} disabled={!newTitle.trim()}>
                  <Icon name="plus" size={14} />
                  Add custom section
                </MiniButton>
                <MiniButton onClick={() => setAdding(false)}>Cancel</MiniButton>
              </div>
            </div>
          ) : (
            <MiniButton onClick={() => setAdding(true)}>
              <Icon name="plus" size={14} />
              Add custom section
            </MiniButton>
          )}
        </div>
      </Panel>

      <p className="text-[0.76rem] leading-relaxed text-muted">
        Current headings: {order.filter((r) => !hidden.has(r)).map((r) => sectionTitle(settings, categorySlug, r)).join(" · ") || "No sections visible"}
      </p>
    </div>
  );
}
