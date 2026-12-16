"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ROLE_LABELS, type AdminRole } from "@/lib/admin-permissions";
import { setUserRole } from "@/lib/actions/admin-users";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/admin/AdminKit";

const ROLES: AdminRole[] = ["user", "support", "moderator", "admin", "super_admin"];

export function RoleSelect({ userId, currentRole }: { userId: string; currentRole: AdminRole }) {
  const router = useRouter();
  const [role, setRole] = useState<AdminRole>(currentRole);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function save() {
    setError("");
    setSaved(false);
    startTransition(async () => {
      const res = await setUserRole({ userId, role });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  const changed = role !== currentRole;

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1.5">
        <span className={LABEL_CLASS}>Access level</span>
        <select value={role} onChange={(e) => setRole(e.target.value as AdminRole)} className={INPUT_CLASS} disabled={pending}>
          {ROLES.map((value) => (
            <option key={value} value={value}>
              {ROLE_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={!changed || pending}
          className="inline-flex items-center justify-center rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition hover:bg-charcoal disabled:pointer-events-none disabled:opacity-45"
        >
          {pending ? "Saving…" : "Update role"}
        </button>
        {saved && !changed ? <span className="text-[0.76rem] text-emerald-700">Role updated.</span> : null}
      </div>
      {error ? (
        <p role="alert" className="text-[0.78rem] text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
