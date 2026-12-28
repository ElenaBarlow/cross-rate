import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';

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

const spriteUrl = `${import.meta.env.BASE_URL}currency-flags.svg`;
let spriteLoaded = false;
let spriteRequest = null;

const loadCurrencyFlagsSprite = () => {
  if (spriteLoaded) return Promise.resolve();

  if (!spriteRequest) {
    spriteRequest = fetch(spriteUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Unable to load the currency flag artwork (${response.status}).`);
        }

        return response.text();
      })
      .then((sprite) => {
        if (!document.getElementById('currency-flags-inline')) {
          const container = document.createElement('div');
          container.id = 'currency-flags-inline';
          container.className = 'currency-flags-sprite';
          container.setAttribute('aria-hidden', 'true');
          container.innerHTML = sprite;
          document.body.appendChild(container);
        }

        spriteLoaded = true;
      })
      .catch((error) => {
        spriteRequest = null;
        throw error;
      });
  }

  return spriteRequest;
};

const getFlagCountryCode = (currencyCode) => {
  if (currencyCode === 'EUR') return 'eu';
  if (currenciesWithoutSingleCountry.has(currencyCode)) return null;
  return currencyCode.slice(0, 2).toLowerCase();
};

const CurrencyFlag = ({ currencyCode }) => {
  const [isSpriteReady, setIsSpriteReady] = useState(spriteLoaded);
  const countryCode = getFlagCountryCode(currencyCode);

  useEffect(() => {
    if (isSpriteReady) return undefined;

    let ignore = false;
    loadCurrencyFlagsSprite()
      .then(() => {
        if (!ignore) setIsSpriteReady(true);
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, [isSpriteReady]);

  if (!countryCode || !isSpriteReady) {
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

export default CurrencyFlag;
