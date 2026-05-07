interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
  id?: string;
}

export function Toggle({ checked, onChange, label, description, id }: ToggleProps) {
  return (
    <label
      htmlFor={id}
      className="flex items-start justify-between gap-4 py-2 cursor-pointer select-none"
    >
      <div>
        {label ? <div className="text-sm font-medium text-white/90">{label}</div> : null}
        {description ? <div className="text-xs text-white/55 mt-0.5">{description}</div> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-emerald ${
          checked
            ? 'bg-emerald border-emerald/60 shadow-glow-emerald'
            : 'bg-white/10 border-white/25'
        }`}
      >
        <span
          aria-hidden
          className={`absolute left-0.5 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}
