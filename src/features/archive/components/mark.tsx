import { Text } from 'react-native';
import { cn } from '@/lib/cn';

/** `\ ∵ /` — the archive's own mark, monospaced and letter-spaced exactly as the web
 *  sets it. It opens and closes the Info card, and signs the masthead. */
export function Mark({ className }: { className?: string }) {
  return (
    <Text
      selectable={false}
      className={cn('font-mono text-sm tracking-[0.4em] text-muted', className)}>
      {'\\ ∵ /'}
    </Text>
  );
}
