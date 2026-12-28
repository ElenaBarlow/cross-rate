import PropTypes from 'prop-types';
import { formatDate, formatNumber } from '../../formatters';

const ConversionResult = ({
  rows,
  selectedRowId,
  onSelectRow,
  fromCurrency,
  currencyListError,
}) => (
  <div className={`conversion-results ${rows.length > 1 ? 'conversion-results-multi' : ''}`}>
    {rows.map((row) => {
      const resultErrorMessage = row.rateError
        ? `Unable to load exchange rate: ${row.rateError}`
        : currencyListError
          ? `Unable to load currency list: ${currencyListError}`
          : '';
      const rate = row.rateData?.rate ?? null;
      const rateDate = row.rateData?.date ?? '';

      const handleKeyDown = (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelectRow(row.id);
        }
      };

      return (
        <div
          key={row.id}
          className="conversion-result-row"
          role="button"
          tabIndex={0}
          aria-selected={selectedRowId === row.id}
          onClick={() => onSelectRow(row.id)}
          onKeyDown={handleKeyDown}
        >
        <p className="exchange-rate-result" aria-live="polite">
          {row.isRateLoading ? (
            'Loading exchange rate...'
          ) : resultErrorMessage ? (
            resultErrorMessage
          ) : row.conversion ? (
            <>
              {`${row.conversion.inputAmount} ${fromCurrency} = ${row.conversion.convertedAmount} ${row.currency}`} <br />
              {`Fee: ${row.conversion.commission} ${row.currency}`} <br />
              {`Final: ${row.conversion.finalAmount} ${row.currency}`}
            </>
          ) : (
            'Enter a valid amount.'
          )}
        </p>
        {!row.isRateLoading && !resultErrorMessage && row.conversion && rateDate && rate !== null && (
          <p className="rate-date">Rate: {formatNumber(rate)} · Rate date: {formatDate(rateDate)}</p>
        )}
        </div>
      );
    })}
  </div>
);

ConversionResult.propTypes = {
  rows: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.number.isRequired,
    currency: PropTypes.string.isRequired,
    rateData: PropTypes.shape({
      date: PropTypes.string,
      rate: PropTypes.number,
    }),
    isRateLoading: PropTypes.bool.isRequired,
    rateError: PropTypes.string.isRequired,
    conversion: PropTypes.shape({
      inputAmount: PropTypes.string.isRequired,
      convertedAmount: PropTypes.string.isRequired,
      commission: PropTypes.string.isRequired,
      finalAmount: PropTypes.string.isRequired,
    }),
  })).isRequired,
  selectedRowId: PropTypes.number.isRequired,
  onSelectRow: PropTypes.func.isRequired,
  fromCurrency: PropTypes.string.isRequired,
  currencyListError: PropTypes.string.isRequired,
};

export default ConversionResult;
