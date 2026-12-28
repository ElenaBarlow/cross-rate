import { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import ConversionInputs from './converter/ConversionInputs';
import ConversionResult from './converter/ConversionResult';
import ExchangeRateChart from './converter/ExchangeRateChart';
import FavoritesPanel from './converter/FavoritesPanel';
import EditFavoriteModal from './converter/EditFavoriteModal';
import { useCurrencies } from '../hooks/useCurrencies';
import { useLatestRates } from '../hooks/useLatestRates';
import { useTimeSeries } from '../hooks/useTimeSeries';
import { useCompareTimeSeries, getCompareSeriesKey } from '../hooks/useCompareTimeSeries';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useFavorites } from '../hooks/useFavorites';
import { calculateConversion } from '../utils/conversion';
import { formatDate } from '../formatters';
import { MAX_AMOUNT, MAX_COMMISSION_RATE } from './converter/converterConstants';

const ConverterForm = ({ isLightMode }) => {
  const [amount, setAmount] = useState('0');
  const debouncedAmount = useDebouncedValue(amount);
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [targetRows, setTargetRows] = useState([{ id: 1, currency: "EGP" }]);
  const [selectedTargetId, setSelectedTargetId] = useState(1);
  const nextTargetId = useRef(2);
  const [commissionRate, setCommissionRate] = useState(0);
  const [isCommissionAtCap, setIsCommissionAtCap] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState('1M');
  const [isCompareEnabled, setIsCompareEnabled] = useState(false);

  const { currencies, currencyListError } = useCurrencies();
  const ratesByRowId = useLatestRates(fromCurrency, targetRows);
  const selectedTarget = targetRows.find((row) => row.id === selectedTargetId) || targetRows[0];
  const selectedRateState = ratesByRowId[selectedTarget.id] || {
    rateData: null,
    isRateLoading: true,
    rateError: '',
  };
  const { chartPoints, isChartLoading, chartError } = useTimeSeries(fromCurrency, selectedTarget.currency, selectedTimeRange);
  const compareSeriesByKey = useCompareTimeSeries(fromCurrency, targetRows, selectedTimeRange, isCompareEnabled);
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

  useEffect(() => {
    if (targetRows.length === 1) {
      setIsCompareEnabled(false);
    }
  }, [targetRows.length]);

  const compareRows = useMemo(() => (
    targetRows.map((row) => {
      const key = getCompareSeriesKey(fromCurrency, row.currency, selectedTimeRange);
      const seriesState = compareSeriesByKey[key];
      const rateState = ratesByRowId[row.id];

      return {
        id: row.id,
        currency: row.currency,
        points: seriesState?.points || [],
        rateData: rateState?.rateData || null,
        isSeriesLoading: isCompareEnabled && (!seriesState || seriesState.isLoading),
        seriesError: seriesState?.error || '',
      };
    })
  ), [targetRows, fromCurrency, selectedTimeRange, compareSeriesByKey, ratesByRowId, isCompareEnabled]);

  const currencySymbol = currenciesByCode[fromCurrency]?.symbol || '';

  const conversionRows = useMemo(() => (
    targetRows.map((row) => {
      const rateState = ratesByRowId[row.id] || {
        rateData: null,
        isRateLoading: true,
        rateError: '',
      };
      const rate = rateState.rateData?.rate ?? null;

      return {
        ...row,
        ...rateState,
        conversion: calculateConversion(debouncedAmount, commissionRate, rate),
      };
    })
  ), [targetRows, ratesByRowId, debouncedAmount, commissionRate]);

  const handleFormSubmit = (e) => {
    e.preventDefault();
  };

  const handleSaveCurrentFavorite = () => {
    handleSaveFavorite({
      fromCurrency,
      toCurrency: selectedTarget.currency,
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

  const handleTargetCurrencyChange = (rowId, currency) => {
    setTargetRows((rows) => rows.map((row) => (
      row.id === rowId ? { ...row, currency } : row
    )));
    setSelectedTargetId(rowId);
  };

  const handleAddTarget = () => {
    const usedCurrencies = new Set(targetRows.map((row) => row.currency));
    const currency = ['EUR', 'GBP', 'JPY', 'EGP'].find((code) => (
      code !== fromCurrency && !usedCurrencies.has(code)
    )) || currencies.find(({ code }) => (
      code !== fromCurrency && !usedCurrencies.has(code)
    ))?.code || 'EUR';
    const id = nextTargetId.current;

    nextTargetId.current += 1;
    setTargetRows((rows) => [...rows, { id, currency }]);
    setSelectedTargetId(id);
  };

  const handleRemoveTarget = (rowId) => {
    if (targetRows.length === 1) return;

    const removedIndex = targetRows.findIndex((row) => row.id === rowId);
    const nextRows = targetRows.filter((row) => row.id !== rowId);
    setTargetRows(nextRows);

    if (selectedTargetId === rowId) {
      setSelectedTargetId(nextRows[Math.min(removedIndex, nextRows.length - 1)].id);
    }
  };

  const handleSwapCurrencies = () => {
    const currentFromCurrency = fromCurrency;
    setFromCurrency(selectedTarget.currency);
    setTargetRows((rows) => rows.map((row) => (
      row.id === selectedTarget.id
        ? { ...row, currency: currentFromCurrency }
        : row
    )));
  };

  const handleSelectFavorite = (pair) => {
    const numericCommissionRate = Number(pair.commissionRate ?? 0);
    const boundedCommissionRate = Number.isFinite(numericCommissionRate)
      ? Math.min(MAX_COMMISSION_RATE, Math.max(0, numericCommissionRate))
      : 0;
    const id = nextTargetId.current;

    nextTargetId.current += 1;
    setFromCurrency(pair.fromCurrency);
    setTargetRows([{ id, currency: pair.toCurrency }]);
    setSelectedTargetId(id);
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
        targetRows={targetRows}
        onTargetCurrencyChange={handleTargetCurrencyChange}
        onAddTarget={handleAddTarget}
        onRemoveTarget={handleRemoveTarget}
        currencies={currencies}
        isLightMode={isLightMode}
      />

              <hr ></hr>

      <ConversionResult
        rows={conversionRows}
        selectedRowId={selectedTarget.id}
        onSelectRow={setSelectedTargetId}
        fromCurrency={fromCurrency}
        currencyListError={currencyListError}
      />

      <ExchangeRateChart
        fromCurrency={fromCurrency}
        toCurrency={selectedTarget.currency}
        rateData={selectedRateState.rateData}
        chartPoints={chartPoints}
        isChartLoading={isChartLoading}
        chartError={chartError}
        selectedTimeRange={selectedTimeRange}
        onTimeRangeChange={setSelectedTimeRange}
        isLightMode={isLightMode}
        targetCount={targetRows.length}
        isCompareEnabled={isCompareEnabled}
        onCompareChange={setIsCompareEnabled}
        compareRows={compareRows}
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
