import PropTypes from 'prop-types';
import currencyFlagsSprite from '../img/currency-flags.svg?raw';

const currenciesWithoutSingleCountry = new Set([
  'ANG',
  'CMD',
  'XAF',
  'XCD',
  'XCG',
  'XDR',
  'XOF',
  'XPF',
]);

const getFlagCountryCode = (currencyCode) => {
  if (currencyCode === 'EUR') return 'eu';
  if (currenciesWithoutSingleCountry.has(currencyCode)) return null;
  return currencyCode.slice(0, 2).toLowerCase();
};

const CurrencyFlag = ({ currencyCode }) => {
  const countryCode = getFlagCountryCode(currencyCode);

  if (!countryCode) {
    return (
      <span className="currency-select__flag currency-select__flag-fallback" aria-hidden="true">¤</span>
    );
  }

  return (
    <svg className="currency-select__flag" viewBox="0 0 640 480" aria-hidden="true" focusable="false">
      <use href={`#currency-flag-${countryCode}`} width="640" height="480" />
    </svg>
  );
};

CurrencyFlag.propTypes = {
  currencyCode: PropTypes.string.isRequired,
};

export const CurrencyFlagsSprite = () => (
  <div
    className="currency-flags-sprite"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: currencyFlagsSprite }}
  />
);

export default CurrencyFlag;
