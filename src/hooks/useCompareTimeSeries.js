import { useEffect, useRef, useState } from 'react';
import { getTimeSeries } from '../api/frankfurter';
import { getErrorMessage } from '../utils/errors';

export const getCompareSeriesKey = (fromCurrency, toCurrency, range) => (
  `${fromCurrency}/${toCurrency}/${range}`
);

export const useCompareTimeSeries = (fromCurrency, targetRows, selectedTimeRange, isEnabled) => {
  const [seriesByKey, setSeriesByKey] = useState({});
  const seriesRef = useRef({});
  const isMountedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isEnabled) return undefined;

    const rowsToFetch = [];

    targetRows.forEach((row) => {
      const key = getCompareSeriesKey(fromCurrency, row.currency, selectedTimeRange);
      const existingSeries = seriesRef.current[key];

      if (!existingSeries || existingSeries.error) {
        seriesRef.current = {
          ...seriesRef.current,
          [key]: {
            points: null,
            isLoading: true,
            error: '',
          },
        };
        rowsToFetch.push({ row, key });
      }
    });

    if (rowsToFetch.length === 0) return undefined;

    setSeriesByKey({ ...seriesRef.current });

    rowsToFetch.forEach(({ row, key }) => {
      getTimeSeries(fromCurrency, row.currency, selectedTimeRange)
        .then((points) => {
          seriesRef.current = {
            ...seriesRef.current,
            [key]: {
              points,
              isLoading: false,
              error: '',
            },
          };
          if (isMountedRef.current) {
            setSeriesByKey({ ...seriesRef.current });
          }
        })
        .catch((error) => {
          seriesRef.current = {
            ...seriesRef.current,
            [key]: {
              points: null,
              isLoading: false,
              error: getErrorMessage(error, 'Unable to load the comparison chart.'),
            },
          };
          if (isMountedRef.current) {
            setSeriesByKey({ ...seriesRef.current });
          }
        });
    });

    return undefined;
  }, [fromCurrency, targetRows, selectedTimeRange, isEnabled]);

  return seriesByKey;
};
