# Test runs

The model is in `assets/model.js` and does not depend on the page, so it can be played automatically. `tests/run_tests.js` plays full 24 month games with fixed strategies and checks that the model behaves the way the economics says it should.

Run: `node tests/run_tests.js`

## 1. Four strategies on the same scenario (seed 2027, normal level)

| Strategy | Score | Grade | Months in 2-6% band | Devaluations | Final inflation | Final unemployment |
|---|---|---|---|---|---|---|
| Hold 6.5% all game | 46 | D | 18 | 1 | 10.1% | 5.5% |
| React early (rule of thumb) | 94 | A | 24 | 0 | 4.8% | 5.9% |
| React late (wait until inflation is 8%) | 45 | D | 18 | 1 | 9.5% | 6.3% |
| Cheap money (2% all game) | -119 | D | 7 | 7 | 30.2% | 2.0% |

"React early" sets the rate each month as 1.5 + inflation + 1.5 × (inflation − 4), a simple rule in the style of the Taylor rule: when inflation is above target, the rate goes up by more than inflation did.

What it shows:
- Doing nothing is not safe: news shocks push inflation out of the band and an oil crash drains reserves until the manat breaks.
- Waiting until inflation is already high is as bad as doing nothing, because the rate works with a delay.
- Cheap money gives the lowest unemployment (2%) but inflation runs to 30% and the manat is devalued 7 times.
- Reacting early is the only strategy that keeps inflation in the band for all 24 months.

## 2. Month by month, "React early"

The oil crash comes in months 9 to 12 and reserves fall from 111 to 27; a food price wave follows in months 16 to 18. The rule lowers the rate during the calm months 13 to 15 and raises it again when the food wave arrives.

| Month | Event | Rate | Inflation | Unemployment | Reserves |
|---|---|---|---|---|---|
| 1 | first month | 9.25 | 5.4 | 5.1 | 103 |
| 6 | budget boost | 7.75 | 4.8 | 5.2 | 108 |
| 9 | oil crash | 6.25 | 4.3 | 5.4 | 89 |
| 12 | oil crash | 5.25 | 3.6 | 6.1 | 27 |
| 16 | food wave | 3.50 | 3.9 | 5.7 | 22 |
| 18 | food wave | 7.00 | 5.1 | 5.6 | 22 |
| 20 | food prices | 7.75 | 6.0 | 5.5 | 13 |
| 21 | calm | 10.50 | 5.7 | 5.6 | 17 |
| 24 | calm | 8.25 | 4.8 | 5.9 | 44 |

The full table for all 24 months is printed by the test script.

## 3. Checks (all pass)

| Check | Result |
|---|---|
| Same seed and same moves give the same score (the Share button depends on this) | 93.87 both times |
| Raising the rate to 10% lowers inflation compared with holding 6.5% | 2.4% vs 4.8% after 12 months |
| The effect is small at first and grows (the lag) | gap 0.02 points in month 1, 2.40 in month 12 |
| The same hike raises unemployment (the trade-off) | 6.9% vs 5.3% |
| A 2% rate all game ends in a devaluation | 7 devaluations |
| Reacting early scores higher than reacting late | 94 vs 45 |
| Harder levels are harder: average score of the rule on 20 scenarios | easy 92, normal 69, hard 46 |

## Limits

The model is deliberately simple: one rate, no government budget decisions, no separate oil sector, fixed parameters chosen to give realistic sizes of effects. It is built to teach the direction and the timing of effects, not to forecast real numbers.
