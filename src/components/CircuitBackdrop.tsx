import { Canvas, Picture } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Easing, cancelAnimation, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { createGame, setPaddleX, stickBall } from '../game/engine';
import { buildBackdrop, buildPreview, buildScene } from '../game/render';
import type { GameState, SkinSpec } from '../game/types';

/** Full-bleed Midnight Circuit background: grid, glows and circuit traces (static Skia picture). */
export function CircuitBackdrop() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const picture = useMemo(() => (size.w > 0 && size.h > 0 ? buildBackdrop(size.w, size.h) : null), [size.w, size.h]);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (s.w === width && s.h === height ? s : { w: width, h: height }));
  };
  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
      {picture ? (
        <Canvas style={StyleSheet.absoluteFill} opaque>
          <Picture picture={picture} />
        </Canvas>
      ) : null}
    </View>
  );
}

interface PreviewProps {
  kind: 'ball' | 'paddle' | 'pair';
  ball: SkinSpec;
  paddle: SkinSpec;
  animated: boolean;
  height: number;
}

/**
 * Skin preview canvas. Static tiles record once; `animated` runs a looping
 * paddle/ball demo entirely on the UI thread.
 */
export function SkinPreview({ kind, ball, paddle, animated, height }: PreviewProps) {
  const [ready, setReady] = useState(false);
  const size = useSharedValue({ w: 0, h: 0 });
  const t = useSharedValue(0);

  useEffect(() => {
    if (!animated) {
      cancelAnimation(t);
      t.value = 0;
      return;
    }
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => {
      cancelAnimation(t);
      t.value = 0;
    };
  }, [animated, t]);

  const picture = useDerivedValue(() => {
    const v = animated ? t.value : 0;
    const s = size.value;
    return buildPreview(s.w, s.h, kind, ball, paddle, v);
  });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height: h } = e.nativeEvent.layout;
    size.value = { w: width, h };
    setReady(true);
  };

  return (
    <View style={{ height, overflow: 'hidden' }} onLayout={onLayout}>
      {ready ? (
        <Canvas style={StyleSheet.absoluteFill} opaque>
          <Picture picture={picture} />
        </Canvas>
      ) : null}
    </View>
  );
}

/** Home hero: a real round layout rendered with the equipped skins, idling in aim phase. */
export function StagePreview({ ball, paddle, height }: { ball: SkinSpec; paddle: SkinSpec; height: number }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const t = useSharedValue(0);
  const stage = useSharedValue<GameState | null>(null);

  useEffect(() => {
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => {
      cancelAnimation(t);
      t.value = 0;
    };
  }, [t]);

  useEffect(() => {
    if (size.w < 10) return;
    stage.value = createGame({
      mode: 'level',
      level: 5,
      wave: 1,
      width: size.w,
      height: size.h,
      seed: 7,
      skinBall: ball,
      skinPaddle: paddle,
      carry: null,
    });
  }, [size, ball, paddle, stage]);

  const picture = useDerivedValue(() => {
    const s = stage.value;
    if (!s) return buildPreview(1, 1, 'ball', ball, paddle, 0);
    const v = t.value;
    setPaddleX(s, s.width / 2 + Math.sin(v * Math.PI * 2) * s.width * 0.26);
    stickBall(s);
    s.time = v * 8;
    return buildScene(s);
  });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height: h } = e.nativeEvent.layout;
    setSize((s) => (s.w === width && s.h === h ? s : { w: width, h }));
  };

  return (
    <View style={{ height, overflow: 'hidden' }} onLayout={onLayout}>
      {size.w > 0 ? (
        <Canvas style={StyleSheet.absoluteFill} opaque>
          <Picture picture={picture} />
        </Canvas>
      ) : null}
    </View>
  );
}
