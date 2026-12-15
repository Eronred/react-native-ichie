import { LayoutAnimation } from 'react-native';

/**
 * The layout change of the next render glides to its place instead of jumping there,
 * and what appears with it fades in. Call it right before the state change.
 */
export function animateNextLayout(duration = 240) {
  LayoutAnimation.configureNext({
    duration,
    update: { type: LayoutAnimation.Types.easeInEaseOut },
    create: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
  });
}
