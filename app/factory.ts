// The offline player loads one local classic script, including under file:///android_asset.
export { SessionClock } from '@factory/core'
export { bindLifecycle, pulse } from '@factory/device'
export { Bloom } from './bloom'
export { characters, suggest, restorePath, Ember } from './discovery.mjs'
export { art } from './portraits.mjs'
export { restoreProgress, stage, recordDay, localDay, repeatPath } from './progress.mts'
export { lesson, quick, standalone, compilePractice, modes } from './library.mts'

export const APP_SHARE_URL = 'https://pranatma.com/' // TODO: Swap with Google Play Store URL after beta testing
