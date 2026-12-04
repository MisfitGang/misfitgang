import { useLocalSearchParams } from 'expo-router';

import { frames } from '@/features/archive/data/frames';
import { FrameViewer } from '@/features/archive/components/frame-viewer';

export default function FrameRoute() {
  const { index } = useLocalSearchParams<{ index: string }>();
  const parsed = Number(index);

  if (!Number.isFinite(parsed) || !frames[parsed]) return null;

  return <FrameViewer index={parsed} />;
}
