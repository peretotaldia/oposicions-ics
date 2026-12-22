import { TOPIC_MAP } from '../../lib/data';
import { cn } from '../../lib/utils';

export function TopicTag({ id, className, withTitle = false }: { id: string; className?: string; withTitle?: boolean }) {
  const topic = TOPIC_MAP[id];
  const especific = topic?.block === 'especific';
  return (
    <span
      title={topic ? `${topic.code}: ${topic.title}` : id}
      className={cn(
        'inline-flex max-w-full items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
        especific
          ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300'
          : 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300',
        className,
      )}
    >
      {id}
      {withTitle && topic && <span className="truncate font-normal">· {topic.title}</span>}
    </span>
  );
}
