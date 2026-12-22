# Central Bank Chair

A monetary policy simulation. You run the Central Bank of Azerbaijan for two years (24 turns, one turn = one month) with one tool: the policy rate. Each month you read the news, look at a three month forecast and set the rate. The game shows what happens to inflation, unemployment, the manat exchange rate, prices and lending.

Live site: https://kreslo-centrobanka.vercel.app (English by default, Russian with the RU button)

An original project by Aylin Garayeva, developed using AI-assisted coding tools.

## Why I built it

The news says "the central bank kept the rate at 6.5%", but it is hard to feel what that means. The game lets you see three ideas from macroeconomics for yourself:

- a rate change does not work at once, it reaches the economy with a delay of about six months;
- pushing inflation down can push unemployment up (the trade-off);
- when people stop trusting the central bank, inflation becomes harder to stop.

## How to play

- Goal: keep inflation inside the central bank's target band of 2 to 6%, keep unemployment at or below 6%, and do not let reserves run out (that forces a 30% devaluation of the manat).
- Points each month: +3 for inflation inside the band, a penalty for every point outside it, +1 for unemployment at or below 6%, a penalty above it, and -15 for a devaluation.
- Final grade from A to D: no devaluation and at least 20 months inside the band are needed for the top grades.
- Three difficulty levels, a replay of the same scenario, and a Share link so a friend can play exactly the same months.

## How the model works

The full description, with sources for the starting numbers, is on the "How the model works" page of the site. In short, every month:

1. The rate reaches the economy slowly (the effective rate moves 1/6 of the way to the new rate on the normal level).
2. A real rate above neutral cools the economy (output gap), a low one heats it.
3. Expectations move toward the 4% target when the bank is trusted, toward current inflation when it is not.
4. Reserves fall when the real rate is low and money leaves the country; at zero the manat is devalued by 30%.
5. Inflation follows expectations, the output gap, news shocks and the weaker manat.
6. Unemployment follows the output gap (Okun's law).

Starting values (rate 6.5%, inflation 5.5%, unemployment 5.2%, 1.70 manat per dollar) come from the Central Bank of Azerbaijan and the State Statistics Committee, autumn 2026. Random events (oil price falls and rises, a food price wave, a US rate rise, a budget boost, a good harvest, a credit boom) are generated from a seed, so the same seed always gives the same game.

This is a learning game on a simple model. It does not predict Azerbaijan's economy and does not give investment advice.

## Files

- `index.html` the game
- `model/index.html` the page "How the model works"
- `o-proekte/index.html` the About page
- `assets/model.js` the economic model (no page code, can be tested on its own)
- `assets/game.js` the game screen and all texts in English and Russian
- `assets/nav.js` the menu and the language switch
- `assets/style.css` the design
- `tests/run_tests.js` test runs of the model, see TESTING.md

No build step: plain HTML, CSS and JavaScript.

## Run it locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000

Run the tests (needs Node.js):

```
node tests/run_tests.js
```

## Publish with GitHub Pages

Settings → Pages → Source: "Deploy from a branch" → Branch: `main`, folder `/ (root)` → Save. After a minute the site is live at `https://USERNAME.github.io/REPOSITORY/`.

If you change a `.js` or `.css` file, raise the number after `?v=` where the HTML links to that file, so browsers do not show the old version.
