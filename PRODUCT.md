# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

University students and their professor in metrology and industrial instrumentation classes. They use the app during class and lab sessions from a laptop or a phone. Students record a practice (instrument, readings, calculations), explain the result, and pick it up again in the next class. The professor validates reference results and observes whether students can explain calculations without help.

## Product Purpose

Bring into one practice what is otherwise split across paper and Excel: the instrument used, the original readings, the chart and the calculations, so a student explaining a result can always trace it back to the reading that produced it. Success for the pilot: students register a practice, explain their results, and resume it in the following class.

## Positioning

A teaching tool, not a lab management system: every number is shown together with its formula, substitution and interpretation, linked to the original ordered readings and the instrument record.

## Operating Context

- Used in class and in the lab, alongside physical instruments (caliper, thermometer, multimeter).
- Professor hands out readings or datasets; students type or paste them (Spanish decimal comma is the norm, e.g. 28,1).
- Reference test cases from the MVP proposal: temperature series 28,1 / 28,3 / 28,2 / 28,4 / 28,0 °C; dimensional 10,02 mm vs 10,00 mm; availability 480 min planned with 60 or 120 min of stops.

## Capabilities and Constraints

- Instruments: record with unique code, metrological data, calibration date and interval, operational state; search, filter, archive when tests exist.
- Tests: ordered readings, optional instrument, reference, conditions; quick view and guided procedure view; mean, sample variance and standard deviation, type A uncertainty of the mean, error, correction, absolute/relative/percent error; copy-on-edit to preserve originals.
- Availability: planned time and stops, operating time and percent available with explanation.
- All data stays in the browser (IndexedDB). No accounts, no backend, no sync. Static export deployed on Vercel.
- UI language: Spanish (neutral, no regionalisms).

## Brand Commitments

Name: MetroLab (MetroLab Web). Own brand; no institutional identity to follow.

## Evidence on Hand

- MVP proposal document v2.0 (19 Nov 2026) with reference test cases.
- No testimonials, institutions, logos or usage data exist; do not fabricate them.

## Product Principles

1. Every result is traceable to its original readings and instrument.
2. Explain, don't just compute: formula, substitution and interpretation sit next to the number.
3. Originals are never overwritten; changes live in identified copies.
4. Equally usable on a phone in the lab and on a laptop in class.
5. Invalid input says exactly what to fix.

## Accessibility & Inclusion

Standard good practice (WCAG AA contrast, keyboard access, readable units next to every value). No additional product-specific requirement established.
