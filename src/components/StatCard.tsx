import type { ComponentType } from 'react';
import { motion } from 'framer-motion';
import type { LucideProps } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: number | string;
  Icon: ComponentType<LucideProps>;
  tone?: 'neutral' | 'safe' | 'caution' | 'risk';
}

const toneStyles: Record<NonNullable<StatCardProps['tone']>, string> = {
  neutral: 'border-white/10 text-white/90',
  safe: 'border-emerald/30 text-emerald shadow-glow-emerald/40',
  caution: 'border-amber/30 text-amber shadow-glow-amber/40',
  risk: 'border-danger/40 text-danger shadow-glow-danger/40',
};

export function StatCard({ label, value, Icon, tone = 'neutral' }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`card p-3 border ${toneStyles[tone]}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-wider text-white/60">{label}</span>
        <Icon size={14} aria-hidden />
      </div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
    </motion.div>
  );
}
