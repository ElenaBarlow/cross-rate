import { useEffect, useState } from 'react';
import { getTimeSeries } from '../api/frankfurter';
import { getErrorMessage } from '../utils/errors';

export const useTimeSeries = (fromCurrency, toCurrency, selectedTimeRange) => {
  const [chartPoints, setChartPoints] = useState([]);
  const [isChartLoading, setIsChartLoading] = useState(true);
  const [chartError, setChartError] = useState('');

  useEffect(() => {
    let ignore = false;

    setIsChartLoading(true);
    setChartPoints([]);
    setChartError('');

    getTimeSeries(fromCurrency, toCurrency, selectedTimeRange)
      .then((points) => {
        if (!ignore) {
          setChartPoints(points);
        }
      })
      .catch((error) => {
        if (!ignore) {
          setChartPoints([]);
          setChartError(getErrorMessage(error, 'Unable to load the exchange rate chart.'));
        }
      })
      .finally(() => {
        if (!ignore) {
          setIsChartLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [fromCurrency, toCurrency, selectedTimeRange]);

  return { chartPoints, isChartLoading, chartError };
};
