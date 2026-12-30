# Prāṇātma · art direction and interaction

## Keep the place people already know

Keep the dawn and dusk landscapes, following the time of day unless the person fixes one, amber silk, lotus, fine progress dial, layered orb with one motion per character, and scrolling wave. Offer five Bloom colours and Wave. Retired Classic selections migrate to Amber Bloom. The UI should feel like a familiar place at a different hour each day.

- Android phone first. The web version uses the same controls, with keyboard access and a bounded reading width. Respect system bars, safe areas, orientation, text enlargement and thumb reach. Start at 320 × 568 and include landscape and tablet checks.
- Home opens on one invitation, e.g. “Day 4 · The Lunar Brake”. Show the practice, actual duration and **Begin** together. Put **Explore all practices** in the first viewport. Keep rhythm adjustment in reach. During a round, reserve the centre for one verb, count and side. Show pause and end at all times.
- Keep Lora for names and DM Sans for controls and tabular counts. Check Sanskrit diacritics and fallbacks. Warm ivory on ink with one amber action. Each portrait gets one secondary colour. Preserve the landscape's depth. Test text contrast over its lightest area. No stacked glass panels, leaderboard, floating badges, or competing ambient effects.
- Write for someone taking a break. “Let the next breath come on its own.” “Try a shorter count.” “Welcome back.” Never diagnose, label someone broken, promise a cure, shame a gap or imply commercial endorsement. Explain unfamiliar Sanskrit on first use. Chants are opt-in, with quiet alternatives.

## Bloom must change shape

The baseline draws a texture in guide.js and scales and rotates it in app.js. Keep it available. A larger copy of the same silhouette fails the new design.

- **Rest.** A dense, warm ember surrounded by six overlapping folds. Reserve an empty centre for the longest localized cue. At idle let a single highlight travel once and settle. No endless decorative loop.
- **Inhale.** The core brightens first. Inner filaments peel apart, their tips unfurl into broad arcs, and gaps open between folds. Outer fibres follow a fraction later. The outline becomes rounder and wider while the inner opening grows faster than the outer radius.
- **Turn.** Let radial speed ease to zero. A fine thread of light reaches the rim. The direction changes on the actual breath boundary. Never create a phantom hold.
- **Exhale.** The outer edges curl inward, then strands fold toward the centre. Light gathers into the core as the gaps close. Keep a little asymmetry between opening and closing. No snap, hard reset, flashing or continuous spinning.
- **Continuity.** Evaluate evolving curves from normalized breath progress and direction. Delay only decorative detail, bounded inside the current phase. Preserve endpoint pose and velocity. The dial, wave, sound, haptic and label share one monotonic session clock. Freeze on pause, background or lost focus. Resume only by action. Skip stale cues after a stalled frame.
- **Implementation budget.** Reuse geometry buffers, glow masks and seeded particles. Avoid per-frame DOM layout, blur passes and canvas resets. Lower particle count, curve samples and pixel density before sacrificing timing. Fall back to Classic if needed. Respect system and app reduced motion with a still guide, stepwise progress, text and optional sound. Never require a gesture.

## Proof before approval

- Compare the same two cycles across Bloom colours at identical counts. Capture the start, quarter, peak, midpoint of exhale and end. After normalizing for radius and rotation, compare gap widths, curvature and inner-to-outer radius. The motion must still read as opening and gathering. Test a direction change, a lost frame, resize, resume and a live switch to Wave. No double cues or shifted timer.
- Target smooth 60 Hz on a named mid-range Android phone. Record a 60-second trace after warmup. Aim for p95 frame interval under 20 ms and no app-caused pause over 50 ms. Report device, renderer, refresh rate and measured results. Desktop emulation alone cannot establish this.
- Use Kognitiv's 180 ms ease for interruptible control feedback. Keep action latency below 100 ms where measured. No delay before pause or stop. Ensure every control has a name, visible focus and a 48 dp target. Aim for WCAG AA contrast, 200% text scaling and TalkBack phase announcements without announcing every tick.
- Test first use with sound off, one hand and no prior yoga vocabulary. A person should recognize how to stop, select a different character and get to the whole library without completing a quiz.
