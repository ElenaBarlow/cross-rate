import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass, faAngleDown, faX} from '@fortawesome/free-solid-svg-icons';
import PropTypes from 'prop-types';
import CurrencyFlag from './CurrencyFlag';

const CurrencySelect = ({ selectedCurrency, handleCurrency, currencies = [] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);
  const dropdownMenuRef = useRef(null);
  const [placeholderText, setPlaceholderText] = useState("Search Currency");

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 661) {
        setPlaceholderText("Search..."); 
        
      }
       else {
        setPlaceholderText("Search Currency...");
      }
    };

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleDropdown = () => setIsOpen(!isOpen);

  const handleOptionClick = (currency) => {
    handleCurrency(currency);
    setIsOpen(false);
    setSearchTerm(''); 
  };

  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
  };

  const filteredCurrencies = currencies.filter(({ code, name }) =>
    code.toLowerCase().includes(searchTerm.toLowerCase()) || 
    name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useLayoutEffect(() => {
    if (!isOpen) return undefined;

    const alignMenuToRowBoundary = () => {
      const menu = dropdownMenuRef.current;
      if (!menu) return;

      menu.style.maxHeight = '';
      const menuRect = menu.getBoundingClientRect();
      const borderBottom = parseFloat(getComputedStyle(menu).borderBottomWidth) || 0;
      const viewportAllowance = window.innerHeight - menuRect.top;
      const availableOuterHeight = Math.min(menuRect.height, viewportAllowance);
      const contentBoundary = availableOuterHeight - borderBottom;
      const rows = [...menu.querySelectorAll('.currency-select__dropdown-item')];
      let rowBoundary = 0;

      for (const row of rows) {
        const bottom = row.getBoundingClientRect().bottom - menuRect.top;
        if (bottom <= contentBoundary + 0.5) {
          rowBoundary = bottom;
        } else {
          break;
        }
      }

      if (rowBoundary > 0) {
        menu.style.maxHeight = `${rowBoundary + borderBottom}px`;
      }
    };

    alignMenuToRowBoundary();
    window.addEventListener('resize', alignMenuToRowBoundary);
    window.addEventListener('scroll', alignMenuToRowBoundary);

    let resizeObserver;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(alignMenuToRowBoundary);
      const rows = dropdownMenuRef.current?.querySelectorAll('.currency-select__dropdown-item') || [];
      rows.forEach((row) => resizeObserver.observe(row));
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(alignMenuToRowBoundary).catch(() => {});
    }

    return () => {
      window.removeEventListener('resize', alignMenuToRowBoundary);
      window.removeEventListener('scroll', alignMenuToRowBoundary);
      resizeObserver?.disconnect();
    };
  }, [isOpen, searchTerm, currencies]);

  const selectedCurrencyName = currencies.find((currency) => currency.code === selectedCurrency)?.name || selectedCurrency;
  
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [dropdownRef]);

  return (
    <div className="currency-select" ref={dropdownRef}>
      <div className="currency-select__selected-value" onClick={toggleDropdown}>
        <CurrencyFlag currencyCode={selectedCurrency} />
        <span className='currency-select-name-text'>{selectedCurrency} - {selectedCurrencyName}</span>
        <span className="currency-select__arrow"><FontAwesomeIcon icon={faAngleDown} /></span>
      </div>
      {isOpen && (
        <div className="currency-select__dropdown-menu" ref={dropdownMenuRef}>
          <div className="currency-select__search-container">
            <span className="currency-select__search-icon">
              <FontAwesomeIcon icon={faMagnifyingGlass} />
            </span>

            <input 
              type="text" 
              className="currency-select__search-input" 
              placeholder={placeholderText} 
              value={searchTerm}
              onChange={handleSearch}
            />

            <span className="currency-select__clear-icon" onClick={() => setSearchTerm('')}>
              <FontAwesomeIcon icon={faX} />
            </span>
          </div>
          {filteredCurrencies.length > 0 ? (
            filteredCurrencies.map(({ code, name }) => (
              <div
                key={code}
                className="currency-select__dropdown-item"
                onClick={() => handleOptionClick(code)}
              >
                <CurrencyFlag currencyCode={code} />
                <div >
                  <span className="currency-select__code">{code}-</span>
                  <span className="currency-select__name">{name}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="currency-select__no-results">No currencies found</div>
          )}
        </div>
      )}
    </div>
  );
};

CurrencySelect.propTypes = {
  selectedCurrency: PropTypes.string.isRequired,
  handleCurrency: PropTypes.func.isRequired,
  currencies: PropTypes.arrayOf(
    PropTypes.shape({
      code: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      symbol: PropTypes.string,
    })
  ),
};

export default CurrencySelect;