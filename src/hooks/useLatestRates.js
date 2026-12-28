import { useEffect, useRef, useState } from 'react';
import { getLatestRate } from '../api/frankfurter';
import { getErrorMessage } from '../utils/errors';

export const useLatestRates = (fromCurrency, targetRows) => {
  const [ratesByRowId, setRatesByRowId] = useState({});
  const ratesRef = useRef({});

  useEffect(() => {
    let ignore = false;
    const currentRates = ratesRef.current;
    const nextRates = {};
    const rowsToFetch = [];

    targetRows.forEach((row) => {
      const pairKey = `${fromCurrency}/${row.currency}`;
      const currentRate = currentRates[row.id];

      if (currentRate?.pairKey === pairKey && (currentRate.rateData || currentRate.rateError)) {
        nextRates[row.id] = currentRate;
      } else {
        nextRates[row.id] = {
          pairKey,
          rateData: null,
          isRateLoading: true,
          rateError: '',
        };
        rowsToFetch.push({ row, pairKey });
      }
    });

    ratesRef.current = nextRates;
    setRatesByRowId(nextRates);

    rowsToFetch.forEach(({ row, pairKey }) => {
      getLatestRate(fromCurrency, row.currency)
        .then((data) => {
          if (ignore || ratesRef.current[row.id]?.pairKey !== pairKey) return;

          const nextState = {
            ...ratesRef.current,
            [row.id]: {
              pairKey,
              rateData: data,
              isRateLoading: false,
              rateError: '',
            },
          };
          ratesRef.current = nextState;
          setRatesByRowId(nextState);
        })
        .catch((error) => {
          if (ignore || ratesRef.current[row.id]?.pairKey !== pairKey) return;

          const nextState = {
            ...ratesRef.current,
            [row.id]: {
              pairKey,
              rateData: null,
              isRateLoading: false,
              rateError: getErrorMessage(error, 'Unable to load the exchange rate.'),
            },
          };
          ratesRef.current = nextState;
          setRatesByRowId(nextState);
        });
    });

    return () => {
      ignore = true;
    };
  }, [fromCurrency, targetRows]);

  return ratesByRowId;
};
