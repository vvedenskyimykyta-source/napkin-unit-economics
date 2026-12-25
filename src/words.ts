import { HORIZON } from './model';
import { months } from './state';

/** The verdict in plain words. No score out of 100, because nobody can explain what 61 means. */
export function verdict(pb: number | null, cost: string): { short: string; long: string } {
  if (pb === null) return { short: 'Not in 3 years', long: `The ${cost} does not come back in ${HORIZON / 12} years. More ads will only make the hole bigger, so start with price or churn.` };
  if (pb === 0) return { short: 'On day 1', long: 'The first payment covers the ads. Before you open something cold, check that the cost is per paying customer and not per install.' };
  const short = `After ${months(pb)}`;
  if (pb <= 3) return { short, long: 'That is fast. If the churn is a real number and not a hope, you have room to spend more.' };
  if (pb <= 6) return { short, long: 'It works. Look at the bank account below before you add budget, half a year is a long time to wait for money.' };
  if (pb <= 12) return { short, long: 'It works on paper. You pay for the customer now and get even next season, so somebody has to cover the months in between.' };
  return { short, long: 'Until then you are a bank for your customers. Banks at least charge interest.' };
}
