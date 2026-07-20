import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { Button } from './button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon: Icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center p-8 text-center min-h-[400px] border border-dashed rounded-xl bg-zinc-50/50 dark:bg-zinc-900/10"
    >
      <div className="bg-primary/10 p-4 rounded-full mb-4 ring-8 ring-primary/5">
        <Icon className="h-8 w-8 text-primary" />
      </div>
      <h3 className="text-xl font-heading font-semibold text-zinc-900 dark:text-zinc-100 mb-2">{title}</h3>
      <p className="text-sm text-zinc-500 max-w-sm mb-6">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} className="shadow-sm">
          {actionLabel}
        </Button>
      )}
    </motion.div>
  );
}
