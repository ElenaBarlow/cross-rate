import { formatNumber } from '../formatters';
import { MAX_COMMISSION_RATE } from '../components/converter/converterConstants';

export const calculateConversion = (amount, commissionRate, rate) => {
  if (rate === null) return null;

  const numericAmount = amount === '' || amount === null || amount === undefined
    ? 0
    : Number(amount);
  const numericCommissionRate = commissionRate === '' || commissionRate === null || commissionRate === undefined
    ? 0
    : Number(commissionRate);

  if (!Number.isFinite(numericAmount) || !Number.isFinite(numericCommissionRate)) {
    return null;
  }

  const boundedCommissionRate = Math.min(MAX_COMMISSION_RATE, Math.max(0, numericCommissionRate));
  const convertedAmount = rate * numericAmount;
  const commission = convertedAmount * (boundedCommissionRate / 100);
  const finalAmount = Math.max(0, convertedAmount - commission);

  if (![convertedAmount, commission, finalAmount].every(Number.isFinite)) {
    return null;
  }

  return {
    inputAmount: formatNumber(numericAmount),
    convertedAmount: formatNumber(convertedAmount),
    commission: formatNumber(commission),
    finalAmount: formatNumber(finalAmount),
  };
};
