/**
 * @fileoverview Whether to show the one-time feed intro to an account that just signed up.
 */
import { createOnceHint } from './onceHintStorage';

const feedIntro = createOnceHint('padpal.feedIntro');

/** Remember that this account just finished signup and has not seen the feed intro. */
export const markFeedIntroPending = feedIntro.markPending;
/** Whether this account should see the feed intro. */
export const feedIntroPending = feedIntro.isPending;
/** Hide the intro for this account on later visits. */
export const dismissFeedIntro = feedIntro.dismiss;
