import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import ConversionInputs from './converter/ConversionInputs';
import ConversionResult from './converter/ConversionResult';
import ExchangeRateChart from './converter/ExchangeRateChart';
import FavoritesPanel from './converter/FavoritesPanel';
import EditFavoriteModal from './converter/EditFavoriteModal';
import { useCurrencies } from '../hooks/useCurrencies';
import { useLatestRate } from '../hooks/useLatestRate';
import { useTimeSeries } from '../hooks/useTimeSeries';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useFavorites } from '../hooks/useFavorites';
import { calculateConversion } from '../utils/conversion';
import { formatDate } from '../formatters';
import { MAX_AMOUNT, MAX_COMMISSION_RATE } from './converter/converterConstants';

const ConverterForm = ({ isLightMode }) => {
  const [amount, setAmount] = useState('0');
  const debouncedAmount = useDebouncedValue(amount);
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EGP");
  const [commissionRate, setCommissionRate] = useState(0);
  const [isCommissionAtCap, setIsCommissionAtCap] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState('1M');

  const { currencies, currencyListError } = useCurrencies();
  const { rateData, isRateLoading, rateError } = useLatestRate(fromCurrency, toCurrency);
  const { chartPoints, isChartLoading, chartError } = useTimeSeries(fromCurrency, toCurrency, selectedTimeRange);
  const {
    favorites,
    isFavorite,
    buttonText,
    isEditOpen,
    editValue,
    setEditValue,
    handleEditFavorite,
    handleEditSave,
    handleEditCancel,
    handleSaveFavorite,
    handleDeleteFavorite,
  } = useFavorites();

  const currenciesByCode = useMemo(() => (
    Object.fromEntries(currencies.map((currency) => [currency.code, currency]))
  ), [currencies]);

  const currencySymbol = currenciesByCode[fromCurrency]?.symbol || '';
  const rate = rateData?.rate ?? null;
  const rateDate = rateData?.date ?? '';

  const conversion = useMemo(() => (
    calculateConversion(debouncedAmount, commissionRate, rate)
  ), [debouncedAmount, commissionRate, rate]);

  const resultErrorMessage = rateError
    ? `Unable to load exchange rate: ${rateError}`
    : currencyListError
      ? `Unable to load currency list: ${currencyListError}`
      : '';

  const handleFormSubmit = (e) => {
    e.preventDefault();
  };

  const handleSaveCurrentFavorite = () => {
    handleSaveFavorite({
      fromCurrency,
      toCurrency,
      amount,
      commissionRate,
    });
  };

  const handleChange = (e) => {
    const value = e.target.value;
    const regex = /^\d+(\.\d{0,2})?$/;

    if (value === "") {
      setAmount(value);
      return;
    }

    if (regex.test(value) && Number(value) <= MAX_AMOUNT) {
      setAmount(value);
    }
  };

  const handleCommissionChange = (e) => {
    const value = e.target.value;

    if (value === '') {
      setCommissionRate(value);
      setIsCommissionAtCap(false);
      return;
    }

    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return;

    if (numericValue < 0) {
      setCommissionRate('0');
      setIsCommissionAtCap(false);
    } else if (numericValue > MAX_COMMISSION_RATE) {
      setCommissionRate(String(MAX_COMMISSION_RATE));
      setIsCommissionAtCap(true);
    } else if (value.length <= 19) {
      setCommissionRate(value);
      setIsCommissionAtCap(false);
    }
  };

  const handleSwapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const handleSelectFavorite = (pair) => {
    const numericCommissionRate = Number(pair.commissionRate ?? 0);
    const boundedCommissionRate = Number.isFinite(numericCommissionRate)
      ? Math.min(MAX_COMMISSION_RATE, Math.max(0, numericCommissionRate))
      : 0;

    setFromCurrency(pair.fromCurrency);
    setToCurrency(pair.toCurrency);
    setAmount(String(pair.amount ?? ''));
    setCommissionRate(String(boundedCommissionRate));
    setIsCommissionAtCap(numericCommissionRate > MAX_COMMISSION_RATE);
  };

  const getCurrentDate = () => formatDate(new Date());

  return (
    <div>

      <form className={`converter-form ${!isLightMode ? 'darkmode' : ''}`} onSubmit={handleFormSubmit}>
      <h2 className="converter-title">Currency Converter</h2>
      <p className='current-date'>{getCurrentDate()}</p>

      <ConversionInputs
        amount={amount}
        onAmountChange={handleChange}
        currencySymbol={currencySymbol}
        commissionRate={commissionRate}
        onCommissionChange={handleCommissionChange}
        isCommissionAtCap={isCommissionAtCap}
        onSwapCurrencies={handleSwapCurrencies}
        fromCurrency={fromCurrency}
        onFromCurrencyChange={setFromCurrency}
        toCurrency={toCurrency}
        onToCurrencyChange={setToCurrency}
        currencies={currencies}
        isLightMode={isLightMode}
      />

              <hr ></hr>

      <ConversionResult
        isRateLoading={isRateLoading}
        resultErrorMessage={resultErrorMessage}
        conversion={conversion}
        fromCurrency={fromCurrency}
        toCurrency={toCurrency}
        rateDate={rateDate}
      />

      <ExchangeRateChart
        fromCurrency={fromCurrency}
        toCurrency={toCurrency}
        rateData={rateData}
        chartPoints={chartPoints}
        isChartLoading={isChartLoading}
        chartError={chartError}
        selectedTimeRange={selectedTimeRange}
        onTimeRangeChange={setSelectedTimeRange}
        isLightMode={isLightMode}
      />

      <FavoritesPanel
        favorites={favorites}
        isFavorite={isFavorite}
        buttonText={buttonText}
        onSaveFavorite={handleSaveCurrentFavorite}
        onSelectFavorite={handleSelectFavorite}
        onEditFavorite={handleEditFavorite}
        onDeleteFavorite={handleDeleteFavorite}
      />

      <EditFavoriteModal
        isOpen={isEditOpen}
        editValue={editValue}
        onEditValueChange={setEditValue}
        onSave={handleEditSave}
        onCancel={handleEditCancel}
      />

      </form>
    </div>
  );
};

ConverterForm.propTypes = {
  isLightMode: PropTypes.bool.isRequired,
};

export default ConverterForm;
