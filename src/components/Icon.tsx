import { Canvas, Picture, Skia } from '@shopify/react-native-skia';
import { PaintStyle, StrokeCap, StrokeJoin } from '@shopify/react-native-skia';
import { useMemo } from 'react';

export type IconName =
  | 'pause'
  | 'play'
  | 'sound'
  | 'soundOff'
  | 'haptic'
  | 'back'
  | 'lock'
  | 'star'
  | 'heart'
  | 'home'
  | 'replay'
  | 'next'
  | 'close'
  | 'trophy'
  | 'waves'
  | 'grid'
  | 'orb'
  | 'bolt'
  | 'check'
  | 'power'
  | 'settings';

/** Original 24×24 vector paths. `fill` shapes are filled, `stroke` shapes are outlined. */
const ICONS: Record<IconName, { fill: string[]; stroke: string[] }> = {
  pause: { fill: ['M7 5h3.5v14H7z', 'M13.5 5H17v14h-3.5z'], stroke: [] },
  play: { fill: ['M8 5.5l10.5 6.5L8 18.5z'], stroke: [] },
  sound: { fill: ['M4 9.5h3.5L12 6v12l-4.5-3.5H4z'], stroke: ['M15 9.2a4 4 0 010 5.6', 'M17.6 6.8a7.6 7.6 0 010 10.4'] },
  soundOff: { fill: ['M4 9.5h3.5L12 6v12l-4.5-3.5H4z'], stroke: ['M15.5 9.5l5 5', 'M20.5 9.5l-5 5'] },
  haptic: { fill: [], stroke: ['M8 3.5h8a1.5 1.5 0 011.5 1.5v14a1.5 1.5 0 01-1.5 1.5H8A1.5 1.5 0 016.5 19V5A1.5 1.5 0 018 3.5z', 'M3 9v6', 'M21 9v6'] },
  back: { fill: [], stroke: ['M14.5 5.5L8 12l6.5 6.5'] },
  lock: { fill: ['M6 10.5h12a1 1 0 011 1V20a1 1 0 01-1 1H6a1 1 0 01-1-1v-8.5a1 1 0 011-1z'], stroke: ['M8.5 10.5V8a3.5 3.5 0 017 0v2.5'] },
  star: { fill: ['M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z'], stroke: [] },
  heart: { fill: ['M12 20.3S4.5 15.6 4.5 10.2A4.2 4.2 0 0112 7.6a4.2 4.2 0 017.5 2.6c0 5.4-7.5 10.1-7.5 10.1z'], stroke: [] },
  home: { fill: ['M4 11.4L12 4l8 7.4V20a1 1 0 01-1 1h-4.5v-5.5h-5V21H5a1 1 0 01-1-1z'], stroke: [] },
  replay: { fill: [], stroke: ['M19.5 12a7.5 7.5 0 11-2.3-5.4', 'M19.5 4.5v4.2h-4.2'] },
  next: { fill: [], stroke: ['M9.5 5.5L16 12l-6.5 6.5'] },
  close: { fill: [], stroke: ['M6 6l12 12', 'M18 6L6 18'] },
  trophy: { fill: ['M7 4h10v3.5a5 5 0 01-10 0z', 'M11 12.5h2v3.5h3.5v3.5h-9V16H11z'], stroke: ['M7 5H4.5v1.5A3.5 3.5 0 008 9.8', 'M17 5h2.5v1.5a3.5 3.5 0 01-3.5 3.3'] },
  waves: { fill: [], stroke: ['M3 9c3-3 6-3 9 0s6 3 9 0', 'M3 15c3-3 6-3 9 0s6 3 9 0'] },
  grid: { fill: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'], stroke: [] },
  orb: { fill: ['M12 8a4 4 0 100 8 4 4 0 000-8z'], stroke: ['M12 3a9 9 0 100 18 9 9 0 000-18z'] },
  bolt: { fill: ['M13 2L5 14h5.5L9 22l10-13h-6z'], stroke: [] },
  check: { fill: [], stroke: ['M5 12.5l4.5 4.5L19 7'] },
  power: { fill: [], stroke: ['M12 3v8', 'M7.2 6.2a7 7 0 109.6 0'] },
  settings: {
    fill: ['M12 10a2 2 0 100 4 2 2 0 000-4z'],
    stroke: ['M4.5 12h3', 'M16.5 12h3', 'M12 4.5v3', 'M12 16.5v3', 'M6.8 6.8l2.1 2.1', 'M15.1 15.1l2.1 2.1', 'M17.2 6.8l-2.1 2.1', 'M8.9 15.1l-2.1 2.1'],
  },
};

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** Crisp Skia-drawn icon; static picture, no per-frame work. */
export function Icon({ name, size = 20, color = '#F8FAFC', strokeWidth = 2 }: IconProps) {
  const picture = useMemo(() => {
    const rec = Skia.PictureRecorder();
    const c = rec.beginRecording(Skia.XYWHRect(0, 0, 24, 24));
    const def = ICONS[name];
    const f = Skia.Paint();
    f.setAntiAlias(true);
    f.setColor(Skia.Color(color));
    for (const d of def.fill) {
      const p = Skia.Path.MakeFromSVGString(d);
      if (p) c.drawPath(p, f);
    }
    const s = Skia.Paint();
    s.setAntiAlias(true);
    s.setColor(Skia.Color(color));
    s.setStyle(PaintStyle.Stroke);
    s.setStrokeWidth(strokeWidth);
    s.setStrokeCap(StrokeCap.Round);
    s.setStrokeJoin(StrokeJoin.Round);
    for (const d of def.stroke) {
      const p = Skia.Path.MakeFromSVGString(d);
      if (p) c.drawPath(p, s);
    }
    return rec.finishRecordingAsPicture();
  }, [name, color, strokeWidth]);
  return (
    <Canvas style={{ width: size, height: size }}>
      <Picture picture={picture} />
    </Canvas>
  );
}
