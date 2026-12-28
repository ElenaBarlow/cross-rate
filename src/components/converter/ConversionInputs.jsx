import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightLeft } from '@fortawesome/free-solid-svg-icons';
import PropTypes from 'prop-types';
import CurrencySelect from '../CurrencySelect';
import { MAX_COMMISSION_RATE } from './converterConstants';

const ConversionInputs = ({
  amount,
  onAmountChange,
  currencySymbol,
  commissionRate,
  onCommissionChange,
  isCommissionAtCap,
  onSwapCurrencies,
  fromCurrency,
  onFromCurrencyChange,
  targetRows,
  onTargetCurrencyChange,
  onAddTarget,
  onRemoveTarget,
  currencies,
  isLightMode,
}) => {
  const [swapButtonMobile, setSwapButtonMobile] = useState(window.innerWidth <= 520);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 520) {
        setSwapButtonMobile(window.innerWidth <= 520);
      } else {
        setSwapButtonMobile(false);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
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
            onChange={onAmountChange}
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
        onChange={onCommissionChange}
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
     <div className="swap-icon" onClick={onSwapCurrencies}>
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
        handleCurrency={onFromCurrencyChange}
        currencies={currencies}
        isLightMode={isLightMode}
      />

    </div>

    {/* Swap icon */}
  {swapButtonMobile && (
     <div className="swap-container">
     <div className="swap-icon" onClick={onSwapCurrencies}>
       <FontAwesomeIcon icon={faRightLeft} />
     </div>
   </div>
  )}

    <div className='label-wrap first-label-wrap'>
    <label>To:
      <button
        type="button"
        className="target-control-button target-add-button"
        aria-label="Add target currency"
        title="Add target currency"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onAddTarget();
        }}
      ><svg xmlns="http://www.w3.org/2000/svg" width="1.5em" height="1.5em" viewBox="0 0 24 24">
	<path d="M0 0h24v24H0z" fill="none" />
	<path fill="currentColor" d="M11 13H5v-2h6V5h2v6h6v2h-6v6h-2z" />
</svg>
</button>
    </label>
      {targetRows.length === 1 ? (
        <CurrencySelect
          selectedCurrency={targetRows[0].currency}
          handleCurrency={(currency) => onTargetCurrencyChange(targetRows[0].id, currency)}
          currencies={currencies}
          isLightMode={isLightMode}
        />
      ) : (
        <div className="target-row first-target-row">
          <CurrencySelect
            selectedCurrency={targetRows[0].currency}
            handleCurrency={(currency) => onTargetCurrencyChange(targetRows[0].id, currency)}
            currencies={currencies}
            isLightMode={isLightMode}
          />
          <button
            type="button"
            className="target-control-button target-remove-button"
            aria-label="Remove first target currency"
            title="Remove first target currency"
            onClick={() => onRemoveTarget(targetRows[0].id)}
          ><svg xmlns="http://www.w3.org/2000/svg" width="1.5em" height="1.5em" viewBox="0 0 24 24">
	<path d="M0 0h24v24H0z" fill="none" />
	<path fill="currentColor" d="M6.4 19L5 17.6l5.6-5.6L5 6.4L6.4 5l5.6 5.6L17.6 5L19 6.4L13.4 12l5.6 5.6l-1.4 1.4l-5.6-5.6z" />
</svg>
</button>
        </div>
      )}
      {targetRows.slice(1).map((row) => (
        <div className="target-row additional-target-row" key={row.id}>
          <CurrencySelect
            selectedCurrency={row.currency}
            handleCurrency={(currency) => onTargetCurrencyChange(row.id, currency)}
            currencies={currencies}
            isLightMode={isLightMode}
          />
          <button
            type="button"
            className="target-control-button target-remove-button"
            aria-label={`Remove ${row.currency} target currency`}
            title={`Remove ${row.currency} target currency`}
            onClick={() => onRemoveTarget(row.id)}
          ><svg xmlns="http://www.w3.org/2000/svg" width="1.5em" height="1.5em" viewBox="0 0 24 24">
	<path d="M0 0h24v24H0z" fill="none" />
	<path fill="currentColor" d="M6.4 19L5 17.6l5.6-5.6L5 6.4L6.4 5l5.6 5.6L17.6 5L19 6.4L13.4 12l5.6 5.6l-1.4 1.4l-5.6-5.6z" />
</svg>
</button>
        </div>
      ))}

    </div>
  </div>
</div>
  );
};

ConversionInputs.propTypes = {
  amount: PropTypes.string.isRequired,
  onAmountChange: PropTypes.func.isRequired,
  currencySymbol: PropTypes.string.isRequired,
  commissionRate: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  onCommissionChange: PropTypes.func.isRequired,
  isCommissionAtCap: PropTypes.bool.isRequired,
  onSwapCurrencies: PropTypes.func.isRequired,
  fromCurrency: PropTypes.string.isRequired,
  onFromCurrencyChange: PropTypes.func.isRequired,
  targetRows: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.number.isRequired,
    currency: PropTypes.string.isRequired,
  })).isRequired,
  onTargetCurrencyChange: PropTypes.func.isRequired,
  onAddTarget: PropTypes.func.isRequired,
  onRemoveTarget: PropTypes.func.isRequired,
  currencies: PropTypes.arrayOf(PropTypes.object).isRequired,
  isLightMode: PropTypes.bool.isRequired,
};

export default ConversionInputs;
