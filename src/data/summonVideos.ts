/**
 * Optional video loops for the Legendary summon scene, by card id. A card without an entry (or whose video fails
 * to load) gets the normal scene built from its artwork, so it is safe to add videos one at a time.
 *
 * Use short muted loops (3 to 6 seconds, .webm or .mp4, under 3 MB) hosted next to the card images, for example:
 *   c97: 'https://pub-xxxx.r2.dev/summon/c97.webm',
 */
export const SUMMON_VIDEOS: Record<string, string> = {};
