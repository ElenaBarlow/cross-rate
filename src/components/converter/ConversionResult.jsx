import PropTypes from 'prop-types';
import { formatDate } from '../../formatters';

const ConversionResult = ({
  isRateLoading,
  resultErrorMessage,
  conversion,
  fromCurrency,
  toCurrency,
  rateDate,
}) => (
  <>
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
  </>
);

ConversionResult.propTypes = {
  isRateLoading: PropTypes.bool.isRequired,
  resultErrorMessage: PropTypes.string.isRequired,
  conversion: PropTypes.shape({
    inputAmount: PropTypes.string.isRequired,
    convertedAmount: PropTypes.string.isRequired,
    commission: PropTypes.string.isRequired,
    finalAmount: PropTypes.string.isRequired,
  }),
  fromCurrency: PropTypes.string.isRequired,
  toCurrency: PropTypes.string.isRequired,
  rateDate: PropTypes.string.isRequired,
};

export default ConversionResult;
