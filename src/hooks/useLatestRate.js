import { useEffect, useState } from 'react';
import { getLatestRate } from '../api/frankfurter';
import { getErrorMessage } from '../utils/errors';

export const useLatestRate = (fromCurrency, toCurrency) => {
  const [rateData, setRateData] = useState(null);
  const [isRateLoading, setIsRateLoading] = useState(true);
  const [rateError, setRateError] = useState('');

  useEffect(() => {
    let ignore = false;

    setIsRateLoading(true);
    setRateData(null);
    setRateError('');

    getLatestRate(fromCurrency, toCurrency)
      .then((data) => {
        if (!ignore) {
          setRateData(data);
        }
      })
      .catch((error) => {
        if (!ignore) {
          setRateData(null);
          setRateError(getErrorMessage(error, 'Unable to load the exchange rate.'));
        }
      })
      .finally(() => {
        if (!ignore) {
          setIsRateLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [fromCurrency, toCurrency]);

  return { rateData, isRateLoading, rateError };
};
