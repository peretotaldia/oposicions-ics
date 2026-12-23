import { BriefcaseMedical, Play } from 'lucide-react';
import type { StudyTask } from '../types';
import { useStartTest } from '../hooks/useStartTest';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';

/** Botons per començar una sessió del pla: test, supòsits o prova completa. */
export function TaskActions({ task, label, variant = 'ghost', className }: { task: StudyTask; label: string; variant?: 'ghost' | 'primary'; className?: string }) {
  const { startTask, startCases } = useStartTest();
  return (
    <span className={cn('flex flex-wrap gap-2', className)}>
      <Button variant={variant} size="sm" icon={Play} onClick={() => startTask(task)}>
        {label}
      </Button>
      {!task.kind && task.caseIds && (
        <Button variant={variant === 'primary' ? 'secondary' : 'ghost'} size="sm" icon={BriefcaseMedical} onClick={() => startCases(task.caseIds ?? [], 'practica')}>
          Supòsit
        </Button>
      )}
    </span>
  );
}
