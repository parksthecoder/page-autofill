/**
 * Unused templates delete themselves. A template that hasn't been used for KEEP_DAYS days is
 * deleted the next time Page Autofill opens on that site (and, for the extension, by a sweep in
 * the background), so old data doesn't linger in a browser nobody is using it in any more.
 * "Used" means filled, saved (created or edited) or imported.
 */
import type { Template } from '../types';

export const KEEP_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

/** When this template deletes itself if it isn't used before then. */
export const expiresAt = (t: Template) => t.lastUsed + KEEP_DAYS * DAY;

export const isExpired = (t: Template, now = Date.now()) => now >= expiresAt(t);

/** Whole days left before it deletes itself (0 on its last day). */
export const daysLeft = (t: Template, now = Date.now()) => Math.max(0, Math.floor((expiresAt(t) - now) / DAY));
