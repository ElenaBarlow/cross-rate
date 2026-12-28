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

    const updateRowRate = (rowId, pairKey, rateState) => {
      if (ignore || ratesRef.current[rowId]?.pairKey !== pairKey) return;

      const nextState = {
        ...ratesRef.current,
        [rowId]: {
          pairKey,
          ...rateState,
        },
      };
      ratesRef.current = nextState;
      setRatesByRowId(nextState);
    };

    rowsToFetch.forEach(({ row, pairKey }) => {
      getLatestRate(fromCurrency, row.currency)
        .then((data) => {
          updateRowRate(row.id, pairKey, {
            rateData: data,
            isRateLoading: false,
            rateError: '',
          });
        })
        .catch((error) => {
          updateRowRate(row.id, pairKey, {
            rateData: null,
            isRateLoading: false,
            rateError: getErrorMessage(error, 'Unable to load the exchange rate.'),
          });
        });
    });

    return () => {
      ignore = true;
    };
  }, [fromCurrency, targetRows]);

  return ratesByRowId;
};
