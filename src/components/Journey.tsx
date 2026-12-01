import { useEffect, useRef, useState } from 'react';
import { Landing } from '../pages/Landing';
import { cn } from '../lib/utils';
import { navigate } from '../lib/navigation';
import { useWorkspace } from '../lib/workspace';

type Destination = 'upload' | 'sample';

export function Journey() {
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const started = useRef(false);
  const { loadSample } = useWorkspace();

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const leave = (destination: Destination) => {
    if (started.current) return;
    started.current = true;
    const finish = () => (destination === 'sample' ? loadSample() : navigate('/upload'));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    setLeaving(true);
    timer.current = setTimeout(finish, 520);
  };

  return (
    <div
      className={cn('journey', 'is-landing', leaving && 'is-leaving')}
      aria-busy={leaving || undefined}
    >
      <Landing onStart={() => leave('upload')} onSample={() => leave('sample')} exiting={leaving} />
      {leaving && (
        <span className="sr-only" role="status">
          Opening your workspace…
        </span>
      )}
    </div>
  );
}
