# Make a change to campus

Want to model a favorite spot, improve a trick, or fix a sidewalk? Start with one change you can show someone in the game.

## Start with your agent

Fork the repository and open your copy in your editor. If you use a coding agent, paste this first and replace the last line with your idea.

> Read [contributing/SKILL.md](SKILL.md) and follow it throughout this change. Find the existing feature closest to my idea and explain where my change fits. Build it in the same style, test it on desktop and mobile, and tell me how to see it in the game. Leave publishing and merging to the maintainer.
>
> My idea is …

Working by hand? The same [project guide](SKILL.md) covers the design and testing checks.

## Try it locally

Use Node.js 22.16 or newer. In your fork, run `npm ci`, then `npm run dev`. Open [the game](http://127.0.0.1:5132/) in two tabs to see both players. Restart the command after editing the client so it rebuilds the game.

Run `npm test` before submitting. For controls or multiplayer changes, run `npx playwright install chromium` once, then `npm run test:controls` and `npm run test:multiplayer` with the local server running.

## Send it for review

1. Commit your changes to a branch in your fork.
2. [Open a pull request](https://github.com/HarryJ12/UMass-Lowell-Cmapus-Simulator/compare) against `main`. Include what changed, how to find it, what you tested, and a screenshot for visual changes.
3. Include your UMass Lowell student email in the pull request description for student verification. **The address will be public.** I only review submissions that include a student email. I’ll review and merge accepted changes.
