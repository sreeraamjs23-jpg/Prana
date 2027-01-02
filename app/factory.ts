// The offline player loads one local classic script, including under file:///android_asset.
export { SessionClock } from '@factory/core'
export { bindLifecycle, pulse } from '@factory/device'
export { Bloom } from './bloom'
export { Orb } from './orb'
export { characters, suggest, restorePath, matched, grown, rhythmIn, moments } from './discovery.mjs'
export { art } from './portraits.mjs'
export { restoreProgress, stage, recordDay, localDay, repeatPath, choosePath, doneOn, cycleOf, earned, restDays, REST_MAX } from './progress.mts'
export { summarise, usual, letter, card, duration, hourName } from './stats.mts'
export * as vault from './vault.mts'
export * as keep from './keep.mts'
declare const __BUILD__: number
/** The versionCode in build.gradle. A change means the app was updated. */
export const BUILD = __BUILD__
export * as together from './together.mts'
export * as sounds from './sounds.mts'
export { paint } from './postcard.mts'
export { medal, cup, picture } from './medals.mts'
export { paths, pathOf, open as openTo, FREE_DAYS } from './paths.mts'
export { lesson, pathLesson, quick, standalone, compilePractice, modes, timing, usualPace, videoFor, handVideos } from './library.mts'
export * as flows from './flow.mts'
export * as programme from './programme.mts'
export * as patterns from './patterns.mts'

// Point this at the Google Play listing once it is public. See HANDOFF.md.
export const APP_SHARE_URL = 'https://pranatma.com/'
