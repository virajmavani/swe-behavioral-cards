import posthog from 'posthog-js';

/**
 * Anonymous usage analytics (PostHog).
 *
 * Privacy rules, see the README's "Data and privacy" section:
 * - Only the named events below are sent, with harmless properties such as the story
 *   format or the built-in preset ID. Never story text, titles, or the names of
 *   competencies or custom sets.
 * - Autocapture, session replay, heatmaps and surveys are off. They could record what
 *   people type or which story they click.
 *
 * Requests go to /relay on this site, which forwards them to PostHog (netlify.toml on
 * Netlify, next.config.ts elsewhere), so ad blockers that block PostHog's own domains
 * don't drop them.
 *
 * Tracking is off unless NEXT_PUBLIC_POSTHOG_KEY is set at build time.
 */

export const ANALYTICS_PATH = '/relay';

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
let enabled = false;

export function initAnalytics(): void {
  if (!key || enabled || typeof window === 'undefined') return;
  posthog.init(key, {
    api_host: ANALYTICS_PATH,
    ui_host: 'https://us.posthog.com',
    defaults: '2026-08-30',
    // Send plain JSON instead of gzip. Proxies can drop the `compression` query
    // parameter or re-encode a binary body, and PostHog then rejects the event
    // ("Failed to parse request"). The events are tiny, so the extra bytes don't matter.
    disable_compression: true,
    person_profiles: 'identified_only',
    capture_pageview: true,
    capture_pageleave: false,
    autocapture: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_exceptions: false,
    capture_performance: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_product_tours: true,
    disable_conversations: true,
    disable_web_experiments: true,
    disable_external_dependency_loading: true,
    // Stops project settings in PostHog from turning any of the above back on.
    advanced_disable_flags: true,
  });
  enabled = true;
}

type Events = {
  story_created: { format: 'STAR' | 'CURL'; preset: string };
  story_saved: { format: 'STAR' | 'CURL'; preset: string };
  practice_started: { scope: 'set' | 'competency' | 'story'; preset: string };
  story_viewed: { preset: string };
  set_switched: { preset: string; custom: boolean };
  set_created: { from_preset: string };
  backup_downloaded: { stories: number };
  backup_restored: Record<string, never>;
};

/** Send one usage event. Does nothing when analytics is off. */
export function track<E extends keyof Events>(event: E, properties: Events[E]): void {
  if (!enabled) return;
  posthog.capture(event, properties);
}
