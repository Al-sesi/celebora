import { Icon } from "@/components/ui/Icon";

const STEPS = [
  { n: 1, label: "Occasion" },
  { n: 2, label: "Design" },
  { n: 3, label: "Details" },
];

export function WizardProgress({ step }: { step: 1 | 2 | 3 }) {
  return (
    <ol className="flex items-center gap-2 sm:gap-3" aria-label="Progress">
      {STEPS.map((item, index) => {
        const state = item.n < step ? "done" : item.n === step ? "current" : "todo";
        return (
          <li key={item.n} className="flex flex-1 items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2.5" aria-current={state === "current" ? "step" : undefined}>
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.78rem] font-semibold transition ${
                  state === "done"
                    ? "bg-ink text-ivory"
                    : state === "current"
                      ? "bg-[linear-gradient(120deg,#e3cb92,#c3a05b)] text-ink shadow-[var(--shadow-gold)]"
                      : "border border-line bg-white text-muted"
                }`}
              >
                {state === "done" ? <Icon name="check" size={14} /> : item.n}
              </span>
              <span
                className={`text-[0.82rem] font-medium ${
                  state === "todo" ? "text-muted" : "text-ink"
                } hidden sm:inline`}
              >
                {item.label}
              </span>
            </div>
            {index < STEPS.length - 1 ? (
              <span className={`h-px flex-1 ${item.n < step ? "bg-ink" : "bg-line"}`} />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
