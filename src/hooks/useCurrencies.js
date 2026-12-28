import { useEffect, useState } from 'react';
import { getCurrencies } from '../api/frankfurter';
import { getErrorMessage } from '../utils/errors';

export const useCurrencies = () => {
  const [currencies, setCurrencies] = useState([]);
  const [currencyListError, setCurrencyListError] = useState('');

  useEffect(() => {
    let ignore = false;

    getCurrencies()
      .then((currencyList) => {
        if (!ignore) {
          setCurrencies(currencyList);
          setCurrencyListError('');
        }
      })
      .catch((error) => {
        if (!ignore) {
          setCurrencies([]);
          setCurrencyListError(getErrorMessage(error, 'Unable to load the currency list.'));
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (currencies.length === 0 || !document.fonts?.load) return;

    const currencyNames = currencies.map(({ name }) => name).join(' ');
    document.fonts.load('600 1rem Montserrat', currencyNames).catch(() => {});
  }, [currencies]);

  return { currencies, currencyListError };
};
