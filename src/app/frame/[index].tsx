import { useLocalSearchParams } from 'expo-router';

import { FrameViewer } from '@/features/archive/components/frame-viewer';
import { useArchiveFrames } from '@/features/archive/lib/archive-frames';

export default function FrameRoute() {
  const { index } = useLocalSearchParams<{ index: string }>();
  const frames = useArchiveFrames();
  const parsed = Number(index);

  if (!Number.isFinite(parsed) || !frames[parsed]) return null;

  return <FrameViewer index={parsed} />;
}
