import { useEffect, useMemo, useRef, useState } from 'react';
import CurrencySelect from './CurrencySelect';
import { Line } from 'react-chartjs-2'; 
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightLeft, faStar, faPenToSquare, faX } from '@fortawesome/free-solid-svg-icons';
import PropTypes from 'prop-types';
import { getCurrencies, getLatestRate, getTimeSeries } from '../api/frankfurter';
import { formatDate, formatNumber } from '../formatters';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const timeRangeButtons = [
  { label: '5D', value: '5D' },
  { label: '1W', value: '1W' },
  { label: '1M', value: '1M' },
  { label: '1Y', value: '1Y' },
  { label: '5Y', value: '5Y' },
];

const getErrorMessage = (error, fallback) => (
  error instanceof Error && error.message ? error.message : fallback
);

const MAX_AMOUNT = 999999999999.99;
const MAX_COMMISSION_RATE = 100;

const ConverterForm = ({ isLightMode }) => {
  const [amount, setAmount] = useState('0');
  const [debouncedAmount, setDebouncedAmount] = useState('0');
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EGP");
  const [favorites, setFavorites] = useState([]);
  const [commissionRate, setCommissionRate] = useState(0);
  const [isCommissionAtCap, setIsCommissionAtCap] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [buttonText, setButtonText] = useState("Save Favorite");
  const [currencies, setCurrencies] = useState([]);
  const [currencyListError, setCurrencyListError] = useState('');
  const [rateData, setRateData] = useState(null);
  const [isRateLoading, setIsRateLoading] = useState(true);
  const [rateError, setRateError] = useState('');
  const [chartPoints, setChartPoints] = useState([]);
  const [isChartLoading, setIsChartLoading] = useState(true);
  const [chartError, setChartError] = useState('');
  const [selectedTimeRange, setSelectedTimeRange] = useState('1M'); 
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [chartInstance, setChartInstance] = useState(null); 
  const [swapButtonMobile, setSwapButtonMobile] = useState(window.innerWidth <= 520);
  const [chartWidth, setChartWidth] = useState(0);
  const chartContainerRef = useRef(null);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedAmount(amount);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [amount]);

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

  const currenciesByCode = useMemo(() => (
    Object.fromEntries(currencies.map((currency) => [currency.code, currency]))
  ), [currencies]);

  const currencySymbol = currenciesByCode[fromCurrency]?.symbol || '';

  const rate = rateData?.rate ?? null;
  const rateDate = rateData?.date ?? '';

  const conversion = useMemo(() => {
    if (rate === null) return null;

    const numericAmount = debouncedAmount === '' || debouncedAmount === null || debouncedAmount === undefined
      ? 0
      : Number(debouncedAmount);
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
  }, [debouncedAmount, commissionRate, rate]);

  const displayChartPoints = useMemo(() => {
    if (!rateData?.date || rate === null || chartPoints.length === 0) {
      return chartPoints;
    }

    const currentPoint = { date: rateData.date, rate };
    const lastPoint = chartPoints[chartPoints.length - 1];

    if (lastPoint.date === currentPoint.date) {
      return [...chartPoints.slice(0, -1), currentPoint];
    }

    if (lastPoint.date < currentPoint.date) {
      return [...chartPoints, currentPoint];
    }

    return chartPoints;
  }, [chartPoints, rateData, rate]);

  const percentageChange = useMemo(() => {
    if (chartPoints.length === 0 || rate === null) return 0;

    const initialRate = chartPoints[0].rate;

    if (!initialRate) return 0;

    const change = ((rate - initialRate) / initialRate) * 100;
    return Number.isFinite(change) ? change : 0;
  }, [chartPoints, rate]);

  const formattedPercentageChange = percentageChange === 0
    ? formatNumber(0)
    : `${percentageChange > 0 ? '+' : '-'}${formatNumber(Math.abs(percentageChange))}`;

  const chartData = {
    labels: displayChartPoints.map((point) => point.date),
    datasets: [
      {
        label: `Exchange Rate: ${fromCurrency} to ${toCurrency} Chart`,
        data: displayChartPoints.map((point) => point.rate),
        borderColor: '#3367d6',
        backgroundColor: 'rgba(51, 103, 214, 0.2)', 
        hoverBackgroundColor: 'rgba(51, 103, 214, 0.1)', 
        hoverRadius: 13, 
        fill: true,
        tension: 0.5,
      },
    ],
  };
  
  const maxChartTicks = chartWidth ? Math.max(2, Math.floor(chartWidth / 88)) : 4;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          title: (items) => (items[0]?.label ? formatDate(items[0].label) : ''),
          label: (context) => formatNumber(context.parsed.y),
        },
      }, 
    },
    scales: {
      x: {
        afterBuildTicks(axis) {
          const lastTick = axis.ticks[axis.ticks.length - 1];
          if (lastTick) {
            lastTick.major = true;
          }
        },
        ticks: {
          autoSkip: true,
          major: {
            enabled: true,
          },
          maxRotation: 0,
          maxTicksLimit: maxChartTicks,
          callback(value) {
            return formatDate(this.getLabelForValue(value));
          },
        },
      },
      y: {
        ticks: {
          callback: (value) => formatNumber(value),
        },
      },
    },
  }

  const handleTimeRangeChange = (range) => {
    setSelectedTimeRange(range);
  };

  const resultErrorMessage = rateError
    ? `Unable to load exchange rate: ${rateError}`
    : currencyListError
      ? `Unable to load currency list: ${currencyListError}`
      : '';

  const handleFormSubmit = (e) => {
    e.preventDefault();
  };

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editPairIndex, setEditPairIndex] = useState(null); 
  const [editValue, setEditValue] = useState(""); 
  
  const handleEditFavorite = (index) => {
    setEditPairIndex(index);
    setEditValue(favorites[index].customName || `${favorites[index].fromCurrency} - ${favorites[index].toCurrency}`);
    setIsEditOpen(true);
  };
  
  const handleEditSave = () => {
    if (editValue.trim() !== "") {
      const updatedFavorites = favorites.map((fav, index) =>
        index === editPairIndex
          ? { ...fav, customName: editValue.trim() } 
          : fav
      );
  
      setFavorites(updatedFavorites);
      localStorage.setItem("favorites", JSON.stringify(updatedFavorites));
      setIsEditOpen(false);
    } else {
      console.error('Edit value is empty');
    }
  };
  
  const handleEditCancel = () => {
    setIsEditOpen(false);
  };
  
 const handleSaveFavorite = () => {
  const favoritePair = {
    fromCurrency,
    toCurrency,
    amount,
    commissionRate,
  };

  const generateUniqueName = (baseName) => {
    const existingNames = favorites
      .map(fav => fav.customName)
      .filter(name => name.startsWith(baseName));

    if (existingNames.length === 0) {
      return baseName;
    }

    const numberSuffixes = existingNames
      .map(name => {
        const numberMatch = name.match(/-(\d+)$/); 
        return numberMatch ? parseInt(numberMatch[1], 10) : 0;
      })
      .filter(num => !isNaN(num));

    const highestNumber = numberSuffixes.length > 0 ? Math.max(...numberSuffixes) : 0;
    const newNumber = highestNumber + 1;

    return `${baseName}-${newNumber}`;
  };

  const existingPair = favorites.find(
    (fav) =>
      fav.fromCurrency === fromCurrency &&
      fav.toCurrency === toCurrency &&
      fav.amount === amount &&
      fav.commissionRate === commissionRate
  );

  if (!existingPair) {
    if (favorites) {
      const newName = generateUniqueName(`${fromCurrency}-${toCurrency}`);
      const updatedFavorites = [...favorites, { ...favoritePair, customName: newName }];
      setFavorites(updatedFavorites);
      localStorage.setItem("favorites", JSON.stringify(updatedFavorites));
      setIsFavorite(true);
      setButtonText("Favorite Saved");

      setTimeout(() => {
        setIsFavorite(false);
        setButtonText("Save as a Favorite");
      }, 1500);
    } 
  } else {
    alert("This favorite pair already exists.");
  }
};

  const handleDeleteFavorite = (pair) => {
    const updatedFavorites = favorites.filter(favorite => favorite !== pair);
    setFavorites(updatedFavorites);
    localStorage.setItem("favorites", JSON.stringify(updatedFavorites));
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
  
  useEffect(() => {
    const savedFavorites = JSON.parse(localStorage.getItem("favorites")) || [];
    setFavorites(savedFavorites);
  }, []);
  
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

  useEffect(() => {
    if (isEditOpen) {
      document.body.style.overflow = 'hidden'; 
    } else {
      document.body.style.overflow = 'auto'; 
    }


    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isEditOpen]);

  useEffect(() => {
    const chartContainer = chartContainerRef.current;
    if (!chartContainer) return undefined;

    const updateChartWidth = () => {
      setChartWidth(chartContainer.getBoundingClientRect().width);
    };

    updateChartWidth();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateChartWidth);
      return () => window.removeEventListener('resize', updateChartWidth);
    }

    const resizeObserver = new ResizeObserver(updateChartWidth);
    resizeObserver.observe(chartContainer);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      if (window.innerWidth <= 520) {
        setSwapButtonMobile(window.innerWidth <= 520); 
      } else {
        setSwapButtonMobile(false);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleChartResize = () => {
      if (chartInstance) {
        chartInstance.resize(); 
      }
    };
  
    window.addEventListener('resize', handleChartResize);
    handleChartResize();
  
    return () => {
      window.removeEventListener('resize', handleChartResize);
    };
  }, [isLightMode, windowWidth, chartInstance]); 

  return (
    <div>
           
      <form className={`converter-form ${!isLightMode ? 'darkmode' : ''}`} onSubmit={handleFormSubmit}>
      <h2 className="converter-title">Currency Converter</h2>
      <p className='current-date'>{getCurrentDate()}</p>

      <div className="form-column">
  <div className="form-group">
    {/* Amount Input */}
    <div className='label-wrap first-label-wrap'>
      <label>Amount:</label>
        <div className="form-input" data-currency-symbol={currencySymbol}>
          <input
            type="text"
            className="amount-input"
            value={amount}
            onChange={handleChange}
            maxLength={15}
            required
          />
      </div>
      </div>
    

    {/* Commission Input */}
    <div className='label-wrap'>
    <label>Commission Rate (%):</label>
      <input
        type="number"
        value={commissionRate}
        className="commission-input"
        onChange={handleCommissionChange}
        min="0"
        max={MAX_COMMISSION_RATE}
        step="0.01"
      />
      {isCommissionAtCap && (
        <p className="input-limit-message" role="alert">Commission is capped at 100%.</p>
      )}
      </div>
  </div>

  <div className="tooltip-container">
                    <div className="icon">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20">
                        <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 22c-5.518 0-10-4.482-10-10s4.482-10 10-10 10 4.482 10 10-4.482 10-10 10zm-1-16h2v6h-2zm0 8h2v2h-2z"></path>
                      </svg>
                    </div>
                    <div className="tooltip">
                      <p>Commission rate is the payment associated with either a fixed payment or percentage of a sale.</p>
                    </div>
                </div>

  {/* Swap icon */}
  {!swapButtonMobile && (
     <div className="swap-container">
     <div className="swap-icon" onClick={handleSwapCurrencies}>
       <FontAwesomeIcon icon={faRightLeft} />
     </div>
   </div>
  )}
  

  {/* Currency Selects */}
  <div className="form-group">
    <div className='label-wrap'>
    <label>From:  </label>
      <CurrencySelect
        selectedCurrency={fromCurrency}
        handleCurrency={setFromCurrency}
        currencies={currencies}
        isLightMode={isLightMode}
      />
  
    </div>

    {/* Swap icon */}
  {swapButtonMobile && (
     <div className="swap-container">
     <div className="swap-icon" onClick={handleSwapCurrencies}>
       <FontAwesomeIcon icon={faRightLeft} />
     </div>
   </div>
  )}
  
    <div className='label-wrap first-label-wrap'>
    <label>To: </label>
      <CurrencySelect
        selectedCurrency={toCurrency}
        handleCurrency={setToCurrency}
        currencies={currencies}
        isLightMode={isLightMode}
      />
   
    </div>
  </div>
</div>
        
              <hr ></hr>

        <p className="exchange-rate-result" aria-live="polite">
          {isRateLoading ? (
            'Loading exchange rate...'
          ) : resultErrorMessage ? (
            resultErrorMessage
          ) : conversion ? (
            <>
              {`${conversion.inputAmount} ${fromCurrency} = ${conversion.convertedAmount} ${toCurrency}`} <br />
              {`Fee: ${conversion.commission} ${toCurrency}`} <br />
              {`Final: ${conversion.finalAmount} ${toCurrency}`}
            </>
          ) : (
            'Enter a valid amount.'
          )}
        </p>
        {!isRateLoading && !resultErrorMessage && conversion && rateDate && (
          <p className="rate-date">Rate date: {formatDate(rateDate)}</p>
        )}

       
        {/* Time Range Selector */}
      <div className='chart-timetable'>
          <div className="time-range-buttons">
            {timeRangeButtons.map((button) => (
              <button
                type="button"
                key={button.value}
                className={`time-range-button ${selectedTimeRange === button.value ? 'active' : ''}`}
                onClick={() => handleTimeRangeChange(button.value)}
              >
                {button.label}
              </button>
            ))}
          </div>
      </div>

        {/* Line Chart to visualize historical exchange rates */}
        <div className="chart-container">
          <div className="chart-title">
          <h2 className="chart-title">
            Exchange Rate Chart
            {!isChartLoading && !chartError && displayChartPoints.length > 1 && (
              <span className={`percentage-change ${percentageChange < 0 ? 'decrease' : percentageChange > 0 ? 'increase' : 'neutral'}`}> ({formattedPercentageChange}%)</span>
            )}
          </h2>

          </div>
          <div className="chart" ref={chartContainerRef}>
            {isChartLoading ? (
              <p className="chart-status">Loading chart...</p>
            ) : chartError ? (
              <p className="chart-status" role="alert">Unable to load chart: {chartError}</p>
            ) : (
              <Line 
                data={chartData} 
                options={chartOptions} 
                ref={(chart) => setChartInstance(chart)} 
              />
            )}
          </div>
          </div>

      

        <button type="button" className={`favorite-button ${isFavorite ? 'favorite-active' : ''}`} onClick={handleSaveFavorite}>
          <FontAwesomeIcon icon={faStar} className={`star-icon ${isFavorite ? 'star-filled' : ''}`} />
          {buttonText}
        </button>

        {/* Display favorite pairs */}
        <ul className="favorites-list">
        {favorites.map((pair, index) => (
  <li key={index} className="favorites-li-edit-button-flex">
    <span onClick={() => handleSelectFavorite(pair)} className="favorite-item">
      ⭐ {pair.customName || `${pair.fromCurrency} - ${pair.toCurrency}`}
    </span>
    <button type="button" onClick={() => handleEditFavorite(index)} className="edit-button">
    <FontAwesomeIcon icon={faPenToSquare} />
    </button>

    <button type="button" className='delete-bin' onClick={() => handleDeleteFavorite(pair)}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 69 14"
                    className="svgIcon bin-top"
                  >
                    <g clipPath="url(#clip0_35_24)">
                      <path
                        fill="black"
                        d="M20.8232 2.62734L19.9948 4.21304C19.8224 4.54309 19.4808 4.75 19.1085 4.75H4.92857C2.20246 4.75 0 6.87266 0 9.5C0 12.1273 2.20246 14.25 4.92857 14.25H64.0714C66.7975 14.25 69 12.1273 69 9.5C69 6.87266 66.7975 4.75 64.0714 4.75H49.8915C49.5192 4.75 49.1776 4.54309 49.0052 4.21305L48.1768 2.62734C47.3451 1.00938 45.6355 0 43.7719 0H25.2281C23.3645 0 21.6549 1.00938 20.8232 2.62734ZM64.0023 20.0648C64.0397 19.4882 63.5822 19 63.0044 19H5.99556C5.4178 19 4.96025 19.4882 4.99766 20.0648L8.19375 69.3203C8.44018 73.0758 11.6746 76 15.5712 76H53.4288C57.3254 76 60.5598 73.0758 60.8062 69.3203L64.0023 20.0648Z"
                      ></path>
                    </g>
                    <defs>
                      <clipPath id="clip0_35_24">
                        <rect fill="white" height="14" width="69"></rect>
                      </clipPath>
                    </defs>
                  </svg>
                
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 69 57"
                    className="svgIcon bin-bottom"
                  >
                    <g clipPath="url(#clip0_35_22)">
                      <path
                        fill="black"
                        d="M20.8232 -16.3727L19.9948 -14.787C19.8224 -14.4569 19.4808 -14.25 19.1085 -14.25H4.92857C2.20246 -14.25 0 -12.1273 0 -9.5C0 -6.8727 2.20246 -4.75 4.92857 -4.75H64.0714C66.7975 -4.75 69 -6.8727 69 -9.5C69 -12.1273 66.7975 -14.25 64.0714 -14.25H49.8915C49.5192 -14.25 49.1776 -14.4569 49.0052 -14.787L48.1768 -16.3727C47.3451 -17.9906 45.6355 -19 43.7719 -19H25.2281C23.3645 -19 21.6549 -17.9906 20.8232 -16.3727ZM64.0023 1.0648C64.0397 0.4882 63.5822 0 63.0044 0H5.99556C5.4178 0 4.96025 0.4882 4.99766 1.0648L8.19375 50.3203C8.44018 54.0758 11.6746 57 15.5712 57H53.4288C57.3254 57 60.5598 54.0758 60.8062 50.3203L64.0023 1.0648Z"
                      ></path>
                    </g>
                    <defs>
                      <clipPath id="clip0_35_22">
                        <rect fill="white" height="57" width="69"></rect>
                      </clipPath>
                    </defs>
                  </svg>
                </button>
  </li>
))}
        </ul>
{isEditOpen && (
  <div className="popup" onClick={handleEditCancel}>
    <div className="popup-content" onClick={(e) => e.stopPropagation()}>
    <div className="popup-label-and-input">
          <label className="popup-label">New Name:</label>
          <input
          className='form-input'
        type="text"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        maxLength={50}
      />
        </div> 
    
        <button type="button" onClick={handleEditSave} className='save-edit-button'>
  <div className="svg-wrapper-1">
    <div className="save-edit-icon-container">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="30"
        height="30"
        className="save-edit-icon"
      >
        <path
          d="M22,15.04C22,17.23 20.24,19 18.07,19H5.93C3.76,19 2,17.23 2,15.04C2,13.07 3.43,11.44 5.31,11.14C5.28,11 5.27,10.86 5.27,10.71C5.27,9.33 6.38,8.2 7.76,8.2C8.37,8.2 8.94,8.43 9.37,8.8C10.14,7.05 11.13,5.44 13.91,5.44C17.28,5.44 18.87,8.06 18.87,10.83C18.87,10.94 18.87,11.06 18.86,11.17C20.65,11.54 22,13.13 22,15.04Z"
        ></path>
      </svg>
    </div>
  </div>
  <span>Save</span>
</button>
     
      <button type="button" onClick={handleEditCancel} className='popup-close-button'><FontAwesomeIcon icon={faX} /> </button>
    </div>
  </div>
)}

      
      </form>
    </div>
  );
};

ConverterForm.propTypes = {
  isLightMode: PropTypes.bool.isRequired,
};

export default ConverterForm;