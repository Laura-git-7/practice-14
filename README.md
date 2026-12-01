# Smart Campus Room Availability Checker

Checks whether a single room (fictional data) is available for a
requested time interval. Built with React, TypeScript, Vite and Vitest.

## Setup
    npm ci
    npm run dev        # start the app

## Checks
    npm test           # Vitest
    npm run typecheck
    npm run lint

## Rules (acceptance criteria)
- AC1: start time is in the future.
- AC2: duration is > 0 and <= 120 minutes.
- AC3: overlapping bookings are unavailable.
- AC4: blocked room is unavailable.
- AC5: result is clear; bookings remain unchanged.
- AC6: invalid inputs show understandable feedback.

## Workflow
Issue -> branch -> commit -> pull request -> review -> merge.
Never push directly to `main`.