import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { currencyFlagIndexes, flagAtlasColumns, flagAtlasRows } from './currencyFlagAtlas';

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

const spriteUrl = `${import.meta.env.BASE_URL}currency-flags.png`;
let spriteLoaded = false;
let spriteRequest = null;

const loadCurrencyFlagsSprite = () => {
  if (spriteLoaded) return Promise.resolve();

  if (!spriteRequest) {
    spriteRequest = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        spriteLoaded = true;
        resolve();
      };
      image.onerror = () => reject(new Error('Unable to load the currency flag artwork.'));
      image.src = spriteUrl;
    }).catch((error) => {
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
  const flagIndex = countryCode ? currencyFlagIndexes[countryCode] : undefined;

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

  if (!countryCode || flagIndex === undefined || !isSpriteReady) {
    return (
      <span className="currency-select__flag currency-select__flag-fallback" aria-hidden="true">¤</span>
    );
  }

  const column = flagIndex % flagAtlasColumns;
  const row = Math.floor(flagIndex / flagAtlasColumns);
  const x = (column / (flagAtlasColumns - 1)) * 100;
  const y = (row / (flagAtlasRows - 1)) * 100;

  return (
    <span
      className="currency-select__flag currency-select__flag-image"
      style={{
        backgroundImage: `url(${spriteUrl})`,
        backgroundPosition: `${x}% ${y}%`,
        backgroundSize: `${flagAtlasColumns * 100}% ${flagAtlasRows * 100}%`,
      }}
      aria-hidden="true"
    />
  );
};

CurrencyFlag.propTypes = {
  currencyCode: PropTypes.string.isRequired,
};

export default CurrencyFlag;
