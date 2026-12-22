import type { PublicExchangeRatesConversion } from '@metaboost/helpers-requests';
import { webExchangeRates } from '@metaboost/helpers-requests';

export type { PublicExchangeRatesConversion };

export async function reqFetchPublicExchangeRates(
  baseUrl: string,
  input: {
    sourceCurrency: string;
    sourceAmountMinor: number;
    amountUnit: string;
  }
) {
  return webExchangeRates.reqFetchPublicExchangeRates(baseUrl, input);
}
