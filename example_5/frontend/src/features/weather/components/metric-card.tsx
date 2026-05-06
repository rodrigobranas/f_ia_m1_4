import { LucideIcon } from "lucide-react";

interface Props {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
}

export const MetricCard = ({ icon: Icon, label, value, hint }: Props) => (
  <div className="flex flex-col justify-between rounded-2xl bg-white/15 p-4 ring-1 ring-white/20 backdrop-blur-xl">
    <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-white/70">
      <Icon className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </div>
    <div className="mt-3 text-2xl font-semibold text-white">{value}</div>
    {hint ? <div className="mt-1 text-xs text-white/70">{hint}</div> : null}
  </div>
);
