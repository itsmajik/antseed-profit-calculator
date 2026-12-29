# Antseed Profit Calculator

**[Open the calculator](https://itsmajik.github.io/antseed-profit-calculator/)** · [Report an issue](https://github.com/itsmajik/antseed-profit-calculator/issues)

How much of your AI token revenue is left after supplier costs, the Antseed fee and hosting? Try your own prices, compare two scenarios and share the numbers with a link. No account, API key or installation needed.

![Calculator showing $283.33 in monthly profit on $1,000 in revenue](preview.png)

## Try a scenario

1. Enter expected monthly revenue before fees, the protocol fee and your share of fixed costs.
2. Enter buy and sell prices in USD per million tokens. Split token volume between uncached input, cached input and output. The shares must total 100%.
3. Select **Compare scenarios** to save a baseline in the tab. Change prices or traffic mix to see the difference.
4. Open **Surplus discount calculator** and enter undiscounted reference rates to estimate a minimum discount across all token types.

**Share scenario** copies a URL with your numeric inputs and forecast period in its fragment. Anyone with the link can read them. Saved comparisons are excluded. The app runs in your browser without analytics or external API calls.

## How the estimate works

The default numbers are illustrative. With $1,000 gross revenue, $666.67 in token purchases, a $40 fee and $10 hosting, estimated profit is **$283.33**. The starting fee follows [Antseed's Base mainnet payment documentation](https://antseed.com/docs/provide/payments/).

- Volume in millions equals gross revenue divided by the weighted sell rate. The weights are shares of tokens, not shares of spending.
- Profit equals gross revenue less the weighted purchase cost of that volume, the protocol fee and fixed costs.
- Break-even revenue equals fixed costs divided by the contribution margin before fixed costs. If sales cannot cover variable costs, increasing volume cannot fix the loss.
- The discount estimate uses the largest percentage reduction needed to bring each reference rate down to its sell price after fees, rounded up to a whole percent. It assumes uniform discounts and identical billing units. It excludes hosting. Changing reference prices, supply, billing rules and unbilled requests can change actual results.
- Annual projections multiply monthly values by 12. Daily projections divide annual values by 365. Include expected gas in fixed costs. Taxes are excluded.

## Run locally

Open `index.html` in a browser. There is no build step. Run `node --test model.test.js` with a current Node.js release to check the math.

This independent community project is unaffiliated with Antseed and Surplus Intelligence. If it helped you price a model, consider starring the repository.
