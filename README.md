<a href="https://calc.nickvvedenskyi.com"><img src="public/cover.png" alt="When does a customer pay you back? 2 stacks of coins, what you pay and what you get" width="100%"></a>

# Napkin

**When does a customer pay you back?** Put in 7 numbers from your subscription and see the month. Also how much money you need in the bank until then, which people usually find out in the bank.

[**Open it, calc.nickvvedenskyi.com**](https://calc.nickvvedenskyi.com). Free, no account, works on a phone.

I am a marketer, and I kept building the same spreadsheet for every new project. This is that spreadsheet, but I can open it on a call and move a slider while the founder is still talking.

## What you get

- The month when 1 customer has paid you back, drawn as 2 stacks of coins. You can move the time and watch the second one grow.
- What 1 customer brings in the first year and in 3 years, and the LTV to CAC number people ask for in a deck.
- The lowest point of your bank account when you run ads every month.
- A table of 25 "what if" cases for cost against churn, or cost against prices. Press a cell and the whole page moves there.
- What has to be true to get the money back in 1, 3, 6 or 12 months. The most you can pay for a customer, the highest churn, the lowest prices.
- Up to 3 versions next to each other, a link with your numbers inside, a text for a chat, a picture for a deck.

Weekly plans, first payment discounts, refunds, fixed fees, cost to serve and free customers are under "More numbers". Nobody needs them in the first minute.

## The 7 numbers

| Number | What to put there |
|---|---|
| Price per month, price per year | What people pay, before fees |
| Buyers who take the year | Share of all paying customers |
| Ads cost for 1 paying customer | Spend divided by people who paid. Not installs, not leads |
| Monthly buyers who leave each month | Monthly churn |
| Yearly buyers who renew | From last year, or a guess |
| Store or payment fee | App Store takes 15 or 30%, Stripe is about 3% in the US |

The examples on the page are round numbers I made up. They are not benchmarks. If you know a benchmark with a source for every number, open an issue, I would love to see it.

## How it counts

Everything is in [`src/model.ts`](src/model.ts), about 170 lines, with [tests](src/model.test.ts) you can check by hand.

- Payback adds up every payment of an average customer and stops when the sum covers the ads. The first payment is day 1.
- Monthly buyers shrink by the churn every month. Yearly buyers pay on day 1 and decide again in month 12.
- The bank account starts from 0 and buys the same number of customers every month. The lowest point is what you need before you start.
- LTV is what a customer brings in 3 years after fees, refunds and the cost to serve. Not the price divided by churn, that one counts forever and forgets the fees.
- It looks 3 years ahead and not further.

What it does not know. Churn is the same every month here, in life it is worse at the start. The cost of a customer stays flat when you spend more, in life it usually grows. Taxes are not counted.

## Run it

```bash
npm install
npm run dev
npm test
```

React, TypeScript and Vite, no other libraries. Your numbers stay in your browser, there is no server and no analytics.

## Who made it

[Nick Vvedenskyi](https://nickvvedenskyi.com). The logic, the questions and the opinions are mine, the code is written together with Claude. I made it for myself and I update it when I need something new. The type is [Geologica](https://github.com/googlefonts/geologica), under the Open Font License.

[MIT](LICENSE)
