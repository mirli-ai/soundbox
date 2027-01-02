/**
 * How a scroll started from code should move. The stylesheet's reduced-motion
 * rule does not reach these: a `behavior` passed to `scrollIntoView` wins over
 * `scroll-behavior`. Read at the time of the scroll, as the setting can change.
 */
export function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}
