import { requireOptionalNativeModule } from 'expo';

interface NativeModule {
  haptic?: (kind: string) => void;
}

let cached: NativeModule | null | undefined;

/**
 * A light tick ('selection') or a firmer tap ('impact'). Does nothing where the native
 * module is unavailable (web, Expo Go).
 */
export function haptic(kind: 'selection' | 'impact' = 'selection'): void {
  if (cached === undefined) {
    try {
      cached = requireOptionalNativeModule<NativeModule>('Ichie');
    } catch {
      cached = null;
    }
  }
  cached?.haptic?.(kind);
}
