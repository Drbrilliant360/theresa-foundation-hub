import { PAYMENT_METHODS } from "@/lib/format";

export function PaymentMethodPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Payment method" className="grid gap-2 sm:grid-cols-3">
      {PAYMENT_METHODS.map((m) => {
        const active = value === m.id;
        return (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(m.id)}
            className={`rounded-lg border p-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              active
                ? "border-primary bg-primary-soft ring-1 ring-primary"
                : "border-border hover:bg-muted"
            }`}
          >
            <span className="font-medium">{m.label}</span>
            <span className="block text-xs text-muted-foreground">{m.hint}</span>
          </button>
        );
      })}
    </div>
  );
}
