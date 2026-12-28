import React, { useEffect, useState } from 'react';
import CurrencySelect from './CurrencySelect';
import { Line } from 'react-chartjs-2'; 
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightLeft, faStar, faPenToSquare, faX } from '@fortawesome/free-solid-svg-icons';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const currencySymbols = {
  AED: "﷼", AFN: "؋", ALL: "L", AMD: "֏", ANG: "ƒ", AOA: "Kz", ARS: "$", AUD: "$", AWG: "ƒ", AZN: "₼",
  BAM: "KM", BBD: "$", BDT: "৳", BGN: "лв", BHD: "د.ب", BIF: "FBu", BMD: "$", BND: "$", BOB: "Bs", BRL: "R$",
  BSD: "$", BTN: "Nu.", BWP: "P", BYN: "Br", BZD: "$", CAD: "$", CDF: "FC", CHF: "CHF", CLP: "$", CNY: "¥",
  COP: "$", CRC: "₡", CUP: "₱", CVE: "$", CZK: "Kč", DJF: "FDj", DKK: "kr", DOP: "RD$", DZD: "د.ج", EGP: "ج.م",
  ERN: "Nfa", ETB: "Br", EUR: "€", FJD: "$", FKP: "£", FOK: "kr", GBP: "£", GEL: "₾", GGP: "£", GHS: "¢",
  GIP: "£", GMD: "D", GNF: "FG", GTQ: "Q", GYD: "$", HKD: "$", HNL: "L", HRK: "kn", HTG: "G", HUF: "Ft",
  IDR: "Rp", IMP: "£", INR: "₹", IQD: "ع.د", IRR: "﷼", ISK: "kr", JEP: "£", JMD: "J$", JOD: "د.ا", JPY: "¥",
  KES: "KSh", KGS: "сом", KHR: "៛", KID: "$", KMF: "Fr", KRW: "₩", KWD: "د.ك", KYD: "$", KZT: "₸", LAK: "₭",
  LBP: "ل.ل", LKR: "Rs", LRD: "$", LSL: "L", LYD: "ل.د", MAD: "د.م.", MDL: "L", MGA: "Ar", MKD: "ден", MMK: "K",
  MNT: "₮", MOP: "MOP$", MRU: "UM", MUR: "₨", MVR: "ރ", MWK: "MK", MXN: "$", MYR: "RM", MZN: "MT", NAD: "$",
  NGN: "₦", NIO: "C$", NOK: "kr", NPR: "Rs", NZD: "$", OMR: "﷼", PAB: "B/.", PEN: "S/", PGK: "K", PHP: "₱",
  PKR: "Rs", PLN: "zł", PYG: "₲", QAR: "ر.ق", RON: "lei", RSD: "дин", RUB: "₽", RWF: "Fr", SAR: "ر.س", SBD: "$",
  SCR: "₨", SDG: "ج.س.", SEK: "kr", SGD: "$", SHP: "£", SLL: "Le", SOS: "Sh", SRD: "$", SSP: "£", STN: "Db",
  SVC: "$", SYP: "ل.س", SZL: "E", THB: "฿", TJS: "ЅМ", TMT: "T", TND: "د.ت", TOP: "T$", TRY: "₺", TTD: "$",
  TVD: "$", TZS: "Sh", UAH: "₴", UGX: "USh", USD: "$", UYU: "$U", UZS: "soʻm", VES: "Bs.S", VND: "₫", VUV: "Vt",
  WST: "WS$", XAF: "Fr", XAG: "XAG", XAU: "XAU", XCD: "$", XDR: "XDR", XOF: "Fr", XPF: "Fr", YER: "﷼", ZAR: "R",
  ZMK: "ZK", ZWL: "Z$"
};

const ConverterForm = ({ isLightMode }) => {
  const [amount, setAmount] = useState(0);
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EGP");
  const [result, setResult] = useState("");
  const [favorites, setFavorites] = useState([]);
  const [commissionRate, setCommissionRate] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [buttonText, setButtonText] = useState("Save Favorite");
  const [currencySymbol, setCurrencySymbol] = useState(currencySymbols[fromCurrency] || "$");
  const [hasFetched, setHasFetched] = useState(false);
  const [historicalRates, setHistoricalRates] = useState([]);
  const [dates, setDates] = useState([]);
  const [selectedTimeRange, setSelectedTimeRange] = useState('1M'); 
  const [percentageChange, setPercentageChange] = useState(0);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [chartInstance, setChartInstance] = useState(null); 
  const [swapButtonMobile, setSwapButtonMobile] = useState(window.innerWidth <= 520);

  const timeRanges = {
    '1D': 1,
    '5D': 5,
    '1W': 7,
    '1M': 30,
    '1Y': 365,
    '5Y': 5 * 365,
  };

  const timeRangeButtons = [
    { label: '1D', value: '1D' },
    { label: '5D', value: '5D' },
    { label: '1W', value: '1W' },
    { label: '1M', value: '1M' },
    { label: '1Y', value: '1Y' },
    { label: '5Y', value: '5Y' },
  ];

  useEffect(() => {
    setCurrencySymbol(currencySymbols[fromCurrency] || "$");
  }, [fromCurrency]);
  
  const calculatePercentageChange = (historicalRates) => {
    if (historicalRates.length < 2) return '0.00'; 
    
    const initialRate = historicalRates[0];
    const latestRate = historicalRates[historicalRates.length - 1];
    
    if (initialRate === 0) return '0.00'; 
    
    const percentageChange = ((latestRate - initialRate) / initialRate * 100).toFixed(2);
    
    return parseFloat(percentageChange) === 0 ? '0.00' : (percentageChange > 0 ? `+${percentageChange}` : percentageChange);
  };
  
   const getExchangeRate = async () => {
    const API_KEY = import.meta.env.VITE_API_KEY; 
    const API_URL = `https://openexchangerates.org/api/latest.json?app_id=${API_KEY}`; 

    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      const fromRate = data.rates[fromCurrency];
      const toRate = data.rates[toCurrency];

      if (!fromRate || !toRate) throw Error("Invalid currency pair!");
  
      const rate = toRate / fromRate;
      const convertedAmount = (rate * amount).toFixed(2);
      const commission = (convertedAmount * (commissionRate / 100)).toFixed(2);
      const finalAmount = (convertedAmount - commission).toFixed(2);
  
      setResult(
        <>
          {`${amount} ${fromCurrency} = ${convertedAmount} ${toCurrency}`} <br />
          {`Fee: ${commission} ${toCurrency}`} <br />
          {`Final: ${finalAmount} ${toCurrency}`}
        </>
      );
    } catch (error) {
      console.log(error);
    } finally {
      setHasFetched(true);
    }
  };

  const getHistoricalRates = async (days) => {
    const API_KEY = import.meta.env.VITE_API_KEY;
    const historicalRates = [];
    const dates = [];
    const today = new Date();
    const interval = days === 1 ? 1 / 24 : (days > 365 ? 7 : 1);
    
    for (let i = 0; i < days; i += interval) {
      const date = new Date(today);
      if (days === 1) {
        date.setHours(today.getHours() - i * 24);
      } else {
        date.setDate(today.getDate() - i);
      }
      const formattedDate = date.toISOString().split('T')[0];
      const API_URL = `https://openexchangerates.org/api/historical/${formattedDate}.json?app_id=${API_KEY}`;
    
      try {
        const response = await fetch(API_URL);
        const data = await response.json();
        const fromRate = data.rates[fromCurrency];
        const toRate = data.rates[toCurrency];
    
        if (fromRate && toRate) {
          const rate = toRate / fromRate;
          historicalRates.push(rate);
          dates.push(formattedDate);
        } else {
          throw new Error('Missing data for selected currencies');
        }
      } catch (error) {
        console.log("Error fetching historical data: ", error);
        historicalRates.push(null);
        dates.push(formattedDate);
      }
    }
    
    setHistoricalRates(historicalRates.reverse());
    setDates(dates.reverse());

    const percentageChange = calculatePercentageChange(historicalRates);
    setPercentageChange(percentageChange);
  };
  
  useEffect(() => {
    getHistoricalRates(timeRanges[selectedTimeRange]);
  }, [fromCurrency, toCurrency, selectedTimeRange]);

  const chartData = {
    labels: dates,
    datasets: [
      {
        label: `Exchange Rate: ${fromCurrency} to ${toCurrency} Chart`,
        data: historicalRates,
        borderColor: '#3367d6',
        backgroundColor: 'rgba(51, 103, 214, 0.2)', 
        hoverBackgroundColor: 'rgba(51, 103, 214, 0.1)', 
        hoverRadius: 13, 
        fill: true,
        tension: 0.5,
      },
    ],
  };
  
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      }, 
    }
  }

  const handleTimeRangeChange = (range) => {
    setSelectedTimeRange(range);
  };

  useEffect(() => {
    getExchangeRate();
  }, [fromCurrency, toCurrency, amount, commissionRate]);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    getExchangeRate();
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
  
    if (value === "" || regex.test(value)) {
      setAmount(value);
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
    setFromCurrency(pair.fromCurrency);
    setToCurrency(pair.toCurrency);
    setAmount(pair.amount);
    setCommissionRate(pair.commissionRate);
    getExchangeRate();
  };
  

  useEffect(() => {
    getExchangeRate();
  }, [fromCurrency, toCurrency]);

  const getCurrentDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0'); 
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear();

    return `${day}/${month}/${year}`;
  };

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
        <div className="form-input" currency-symbol={currencySymbol}>
          <input
            type="text"
            className="amount-input"
            value={amount}
            onChange={handleChange}
            maxLength={19}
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
        onChange={(e) => {
          const value = e.target.value;
          if (value === '' || value.length <= 19) {
            const parsedValue = value === '' ? '' : parseFloat(value).toFixed(2);
            setCommissionRate(parsedValue === '' ? '' : parseFloat(parsedValue));
          }
        }}
        min="0"
        step="0.01"
      />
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
        isLightMode={isLightMode}
      />
   
    </div>
  </div>
</div>
        
              <hr ></hr>

        <p className="exchange-rate-result">
          {result}
        </p>

       
        {/* Time Range Selector */}
      <div className='chart-timetable'>
          <div className="time-range-buttons">
            {timeRangeButtons.map((button) => (
              <button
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
  Exchange Rate Chart<span className={`percentage-change ${percentageChange < 0 ? 'decrease' : percentageChange > 0 ? 'increase' : 'neutral'}`}> ({percentageChange}%)</span>
</h2>

          </div>
          <div className="chart">
            <Line 
              data={chartData} 
              options={chartOptions} 
              ref={(chart) => setChartInstance(chart)} 
            />
          </div>
          </div>

      

        <button type="button" className={`favorite-button ${isFavorite ? 'favorite-active' : ''}`} onClick={handleSaveFavorite}>
          <FontAwesomeIcon icon={faStar} className={`star-icon ${isFavorite ? 'star-filled' : ''}`} />
          {buttonText}
        </button>

        {/* Display favorite pairs */}
        {favorites.map((pair, index) => (
           <React.Fragment key={index}>
  <div className="favorites-li-edit-button-flex">
    <li onClick={() => handleSelectFavorite(pair)} className="favorite-item">
      ⭐ {pair.customName || `${pair.fromCurrency} - ${pair.toCurrency}`}
    </li>
    <button onClick={() => handleEditFavorite(index)} className="edit-button">
    <FontAwesomeIcon icon={faPenToSquare} />
    </button>

    <button  className='delete-bin' onClick={() => handleDeleteFavorite(pair)}>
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
  </div>

  </React.Fragment> 
))}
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
    
        <button onClick={handleEditSave} className='save-edit-button'>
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
     
      <button onClick={handleEditCancel} className='popup-close-button'><FontAwesomeIcon icon={faX} /> </button>
    </div>
  </div>
)}

      
      </form>
    </div>
  );
};

export default ConverterForm;