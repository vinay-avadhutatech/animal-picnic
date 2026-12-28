# Evening ending

## Intent
A long play session winds down and ends inside the story, so stopping is not an abrupt cut.

## Goals
- A gradual, predictable ending in every game, including Animal Taxi.
- The child finishes by doing something (tucking animals in).

## Non-goals
- No mute, black and white, countdown, score or reward for coming back.
- No narrowing of games, no slower animations.
- Nothing about other apps. A grown-up handles those (Guided Access).

## Constraints
Static files, no build step. Tap only, no failing, no reading. Public repo. Raise the cache version in `sw.js`.

## Behaviour
| Play time | What happens |
|---|---|
| 0 to 12 min | The game as it is now. |
| 12 to 15 min | A warm dusk tint deepens slowly. Colours stay easy to tell apart. Cheers, bursts and sparkles stop; a soft sound replaces them. |
| 15 min | Bedtime starts when the current round ends, or at 18 min at the latest. |
| Bedtime | A night screen with three animals. Each tap tucks one in. |
| All asleep | Moon and sleeping animals. Taps do nothing but a quiet breathing movement. |

- Play time counts only while the game is on screen, and carries across games.
- It is saved on the phone, so closing and reopening does not reset it.
- Night lasts 60 minutes, then a fresh session. A break of 60 minutes during the day also resets the count.
- Grown-up wake: tap the four screen corners clockwise from top left within 5 seconds.

## Approaches
- **One shared script (chosen):** `evening.js`, used by `index.html` and `road.html`, holds the clock, tint and bedtime screen. Each game only reports the end of a round. One place to change times.
- **A separate ending in each game:** fits each story better, but six versions to build and keep in step.
- **Guided Access time limit only:** no code, but cuts off mid-action.

## Left to the builder
Tint colours, which three animals, the sounds, what counts as a round in each game, and a way to test with short times.
