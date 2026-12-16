"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Field, inputClass, MiniButton, Notice, Panel, Toggle } from "@/components/editor/ui";
import { uploadOwnerFile } from "@/components/editor/upload";
import { formatFileSize } from "@/lib/media";
import {
  deleteAlbum,
  deleteMedia,
  reorderAlbums,
  reorderMedia,
  reviewGuestMedia,
  saveAlbum,
  setMediaAlbum,
  updateMedia,
} from "@/lib/actions/media";
import type { AlbumWithMedia, MediaWithUrls } from "@/lib/types";

export function GalleryTab({
  projectId,
  albums,
  guestUploadsEnabled,
  onToggleGuestUploads,
}: {
  projectId: string;
  albums: AlbumWithMedia[];
  guestUploadsEnabled: boolean;
  onToggleGuestUploads: (next: boolean) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newVisibility, setNewVisibility] = useState<"public" | "private">("public");

  const pending = albums.flatMap((album) => album.media.filter((m) => m.status === "pending" && m.source === "guest"));

  async function run(key: string, action: () => Promise<{ ok: boolean; error?: string }>, success?: string) {
    setError("");
    setNotice("");
    setBusy(key);
    const result = await action();
    setBusy(null);
    if (!result.ok) {
      setError(result.error || "Something went wrong. Please try again.");
      return false;
    }
    if (success) setNotice(success);
    router.refresh();
    return true;
  }

  async function createAlbum() {
    if (!newName.trim()) return;
    const ok = await run("create-album", () =>
      saveAlbum({ projectId, name: newName, description: newDescription, visibility: newVisibility }),
    );
    if (ok) {
      setNewName("");
      setNewDescription("");
      setNewVisibility("public");
      setCreating(false);
    }
  }

  function moveAlbum(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= albums.length) return;
    const ids = albums.map((a) => a.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void run("order-albums", () => reorderAlbums({ projectId, ids }));
  }

  return (
    <div className="flex flex-col gap-4">
      {error ? <Notice ok={false} text={error} /> : null}
      {notice ? <Notice ok text={notice} /> : null}

      <Panel
        title="Guest uploads"
        description="Let guests send their photos and videos. You review everything before it appears on your website."
      >
        <Toggle
          checked={guestUploadsEnabled}
          onChange={onToggleGuestUploads}
          label="Accept guest photos and videos"
          hint="A private upload link and QR code appear on your website and in the Share tab."
        />
      </Panel>

      {pending.length > 0 ? (
        <Panel title={`Waiting for review (${pending.length})`} description="Approve to publish, or decline to keep it off the website.">
          <ul className="flex flex-col gap-3">
            {pending.map((item) => {
              const album = albums.find((a) => a.id === item.album_id) ?? albums.find((a) => a.media.some((m) => m.id === item.id));
              return (
                <li key={item.id} className="rounded-2xl border border-line bg-cream/30 p-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="h-24 w-full overflow-hidden rounded-xl bg-cream sm:h-20 sm:w-28">
                      {item.kind === "video" ? (
                        <video src={`${item.url}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.thumbUrl || item.url} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.88rem] font-medium text-ink">
                        {item.contributor_name ? `From ${item.contributor_name}` : "Guest contribution"}
                      </p>
                      <p className="mt-0.5 truncate text-[0.78rem] text-muted">
                        {item.caption || "No caption"} · {album?.name ?? "No album"} · {formatFileSize(item.size_bytes)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <MiniButton
                        tone="ink"
                        disabled={busy !== null}
                        onClick={() => void run(`approve-${item.id}`, () => reviewGuestMedia({ projectId, mediaId: item.id, status: "approved" }), "Photo added to the gallery.")}
                      >
                        <Icon name="check" size={13} />
                        Approve
                      </MiniButton>
                      <MiniButton
                        disabled={busy !== null}
                        onClick={() => void run(`reject-${item.id}`, () => reviewGuestMedia({ projectId, mediaId: item.id, status: "rejected" }), "Contribution declined.")}
                      >
                        Decline
                      </MiniButton>
                      <MiniButton
                        tone="danger"
                        disabled={busy !== null}
                        title="Delete permanently"
                        onClick={() => {
                          if (window.confirm("Delete this contribution permanently?")) {
                            void run(`delete-${item.id}`, () => deleteMedia({ projectId, mediaId: item.id }), "Contribution deleted.");
                          }
                        }}
                      >
                        <Icon name="trash" size={13} />
                      </MiniButton>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      <Panel
        title="Albums"
        description="Group photos and videos into albums. Choose which albums are public."
        actions={
          <MiniButton tone="ink" onClick={() => setCreating((v) => !v)}>
            <Icon name={creating ? "close" : "plus"} size={14} />
            {creating ? "Cancel" : "New album"}
          </MiniButton>
        }
      >
        {creating ? (
          <div className="mb-5 rounded-2xl border border-line bg-cream/30 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Album name">
                <input className={inputClass} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Traditional Ceremony" maxLength={80} />
              </Field>
              <Field label="Visibility">
                <select className={inputClass} value={newVisibility} onChange={(e) => setNewVisibility(e.target.value as "public" | "private")}>
                  <option value="public">Public — visible to everyone who can open the gallery</option>
                  <option value="private">Private — only shown after the gallery is unlocked</option>
                </select>
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <input className={inputClass} value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="Optional short description" maxLength={400} />
              </Field>
            </div>
            <div className="mt-3">
              <MiniButton tone="gold" onClick={() => void createAlbum()} disabled={!newName.trim() || busy !== null}>
                <Icon name="plus" size={14} />
                {busy === "create-album" ? "Creating…" : "Create album"}
              </MiniButton>
            </div>
          </div>
        ) : null}

        {albums.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-[0.88rem] text-muted">
            No albums yet. Create your first album to start adding photos and videos.
          </p>
        ) : (
          <ul className="flex flex-col gap-5">
            {albums.map((album, index) => (
              <AlbumCard
                key={album.id}
                projectId={projectId}
                album={album}
                allAlbums={albums}
                isFirst={index === 0}
                isLast={index === albums.length - 1}
                busy={busy}
                onMove={(dir) => moveAlbum(index, dir)}
                run={run}
              />
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function AlbumCard({
  projectId,
  album,
  allAlbums,
  isFirst,
  isLast,
  busy,
  onMove,
  run,
}: {
  projectId: string;
  album: AlbumWithMedia;
  allAlbums: AlbumWithMedia[];
  isFirst: boolean;
  isLast: boolean;
  busy: string | null;
  onMove: (dir: -1 | 1) => void;
  run: (key: string, action: () => Promise<{ ok: boolean; error?: string }>, success?: string) => Promise<boolean>;
}) {
  const visibleMedia = album.media.filter((m) => m.status !== "rejected");
  const isPseudo = album.id === "unassigned";
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(album.name);
  const [description, setDescription] = useState(album.description ?? "");
  const [visibility, setVisibility] = useState<"public" | "private">(album.visibility);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const [uploadError, setUploadError] = useState("");
  const router = useRouter();

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    setUploadError("");
    setUploading(true);
    let done = 0;
    for (const file of files) {
      setProgress(`Uploading ${done + 1} of ${files.length}: ${file.name}`);
      const result = await uploadOwnerFile({ projectId, purpose: "media", file, albumId: album.id });
      if (!result.ok) {
        setUploadError(`${file.name}: ${result.error || "upload failed"}`);
        break;
      }
      done += 1;
    }
    setUploading(false);
    setProgress("");
    if (fileRef.current) fileRef.current.value = "";
    if (done > 0) router.refresh();
  }

  async function saveEdit() {
    const ok = await run(`edit-${album.id}`, () => saveAlbum({ projectId, id: album.id, name, description, visibility }), "Album updated.");
    if (ok) setEditing(false);
  }

  function moveMedia(media: MediaWithUrls[], index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= media.length) return;
    const ids = media.map((m) => m.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void run("order-media", () => reorderMedia({ projectId, ids }), "Order saved.");
  }

  return (
    <li className="rounded-[1.25rem] border border-line bg-cream/20 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-display text-[1.15rem] leading-tight text-ink">{album.name}</h4>
            <span className={`rounded-full px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] ${album.visibility === "public" ? "bg-cream text-gold-deep" : "bg-ink text-ivory"}`}>
              {album.visibility === "public" ? "Public" : "Private"}
            </span>
            <span className="text-[0.75rem] text-muted">{visibleMedia.length} item{visibleMedia.length === 1 ? "" : "s"}</span>
          </div>
          {album.description ? <p className="mt-1 text-[0.82rem] text-muted">{album.description}</p> : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <button type="button" aria-label="Move album up" onClick={() => onMove(-1)} disabled={isFirst || isPseudo} className="grid h-7 w-7 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-ink hover:text-ink disabled:opacity-30">
            <Icon name="arrow-up" size={13} />
          </button>
          <button type="button" aria-label="Move album down" onClick={() => onMove(1)} disabled={isLast || isPseudo} className="grid h-7 w-7 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-ink hover:text-ink disabled:opacity-30">
            <Icon name="arrow-down" size={13} />
          </button>
          {!isPseudo ? (
            <MiniButton onClick={() => setEditing((v) => !v)}>
              <Icon name="edit" size={13} />
              Edit
            </MiniButton>
          ) : null}
          <MiniButton onClick={() => fileRef.current?.click()} disabled={uploading}>
            <Icon name="upload" size={13} />
            {uploading ? "Uploading…" : "Add media"}
          </MiniButton>
          {!isPseudo ? (
            <MiniButton
              tone="danger"
              title="Delete album and its media"
              onClick={() => {
                if (window.confirm(`Delete "${album.name}" and all ${visibleMedia.length} item(s) inside it? This cannot be undone.`)) {
                  void run(`delete-album-${album.id}`, () => deleteAlbum({ projectId, albumId: album.id }), "Album deleted.");
                }
              }}
            >
              <Icon name="trash" size={13} />
            </MiniButton>
          ) : null}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />
      {progress ? <p className="mt-2 text-[0.8rem] text-gold-deep">{progress}</p> : null}
      {uploadError ? <p className="mt-2 text-[0.8rem] text-red-700">{uploadError}</p> : null}

      {editing ? (
        <div className="mt-4 rounded-2xl border border-line bg-white p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Album name">
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
            </Field>
            <Field label="Visibility">
              <select className={inputClass} value={visibility} onChange={(e) => setVisibility(e.target.value as "public" | "private")}>
                <option value="public">Public</option>
                <option value="private">Private — only after the gallery is unlocked</option>
              </select>
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={400} />
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <MiniButton tone="ink" onClick={() => void saveEdit()} disabled={busy !== null || !name.trim()}>
              {busy === `edit-${album.id}` ? "Saving…" : "Save album"}
            </MiniButton>
            <MiniButton onClick={() => setEditing(false)}>Cancel</MiniButton>
          </div>
        </div>
      ) : null}

      {visibleMedia.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-line bg-white/60 px-4 py-6 text-center text-[0.82rem] text-muted">
          This album is empty. Add photos or videos to bring it to life.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {visibleMedia.map((item, index) => (
            <MediaTile
              key={item.id}
              projectId={projectId}
              item={item}
              allAlbums={allAlbums.filter((a) => a.id !== album.id)}
              isFirst={index === 0}
              isLast={index === visibleMedia.length - 1}
              busy={busy}
              onMove={(dir) => moveMedia(visibleMedia, index, dir)}
              run={run}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function MediaTile({
  projectId,
  item,
  allAlbums,
  isFirst,
  isLast,
  busy,
  onMove,
  run,
}: {
  projectId: string;
  item: MediaWithUrls;
  allAlbums: AlbumWithMedia[];
  isFirst: boolean;
  isLast: boolean;
  busy: string | null;
  onMove: (dir: -1 | 1) => void;
  run: (key: string, action: () => Promise<{ ok: boolean; error?: string }>, success?: string) => Promise<boolean>;
}) {
  const [caption, setCaption] = useState(item.caption ?? "");
  const [savingCaption, setSavingCaption] = useState(false);

  async function saveCaption() {
    if ((item.caption ?? "") === caption.trim()) return;
    setSavingCaption(true);
    await run(`caption-${item.id}`, () => updateMedia({ projectId, mediaId: item.id, caption }));
    setSavingCaption(false);
  }

  return (
    <li className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="relative aspect-[4/3] bg-cream">
        {item.kind === "video" ? (
          <video src={`${item.url}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.thumbUrl || item.url} alt="" className="h-full w-full object-cover" />
        )}
        {item.kind === "video" ? (
          <span className="absolute left-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-ink/80 text-ivory">
            <Icon name="play" size={13} />
          </span>
        ) : null}
        {item.source === "guest" ? (
          <span className="absolute right-2 top-2 rounded-full bg-ivory/95 px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-gold-deep">
            Guest · {item.contributor_name || "Anonymous"}
          </span>
        ) : null}
      </div>
      <div className="p-3">
        <input
          className={`${inputClass} py-2 text-[0.8rem]`}
          value={caption}
          placeholder="Add a caption…"
          maxLength={240}
          onChange={(e) => setCaption(e.target.value)}
          onBlur={() => void saveCaption()}
          aria-label="Caption"
        />
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button type="button" aria-label="Move earlier" onClick={() => onMove(-1)} disabled={isFirst || busy !== null} className="grid h-7 w-7 place-items-center rounded-full border border-line text-muted transition hover:border-ink hover:text-ink disabled:opacity-30">
            <Icon name="arrow-left" size={13} />
          </button>
          <button type="button" aria-label="Move later" onClick={() => onMove(1)} disabled={isLast || busy !== null} className="grid h-7 w-7 place-items-center rounded-full border border-line text-muted transition hover:border-ink hover:text-ink disabled:opacity-30">
            <Icon name="arrow-right" size={13} />
          </button>
          <select
            aria-label="Move to album"
            value=""
            disabled={busy !== null}
            onChange={(e) => {
              const value = e.target.value;
              if (value === "") return;
              const target = value === "none" ? null : value;
              void run(`move-${item.id}`, () => setMediaAlbum({ projectId, mediaIds: [item.id], albumId: target }), "Moved.");
            }}
            className="h-7 rounded-full border border-line bg-white px-2 text-[0.72rem] text-charcoal outline-none"
          >
            <option value="">Move to…</option>
            <option value="none">No album</option>
            {allAlbums.map((album) => (
              <option key={album.id} value={album.id}>
                {album.name}
              </option>
            ))}
          </select>
          {savingCaption ? <span className="text-[0.7rem] text-muted">Saving…</span> : null}
          <button
            type="button"
            aria-label="Delete item"
            disabled={busy !== null}
            onClick={() => {
              if (window.confirm("Delete this item permanently?")) {
                void run(`delete-media-${item.id}`, () => deleteMedia({ projectId, mediaId: item.id }), "Item deleted.");
              }
            }}
            className="ml-auto grid h-7 w-7 place-items-center rounded-full border border-line text-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
          >
            <Icon name="trash" size={13} />
          </button>
        </div>
      </div>
    </li>
  );
}
