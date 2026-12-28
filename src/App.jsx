import { useEffect, useState } from 'react';
import ConverterForm from "./components/ConverterForm";
import { CurrencyFlagsSprite } from './components/CurrencyFlag';
import '../src/index.css';
function App() {
  const [isLightMode, setIsLightMode] = useState(() => {
    const savedMode = localStorage.getItem('isLightMode');
    return savedMode !== null ? JSON.parse(savedMode) : true; 
  });

  useEffect(() => {
    localStorage.setItem('isLightMode', JSON.stringify(isLightMode));
  }, [isLightMode]);

  const handleDarkModeToggle = () => {
    setIsLightMode((prevMode) => !prevMode);
  };

  return (
    <div className={`container ${!isLightMode ? 'darkmode' : ''}`}>
      <CurrencyFlagsSprite />
      <div className="dark-mode-wrapper">
        <label className="switch">
          <input
            className="toggle"
            id="toggle"
            type="checkbox"
            onChange={handleDarkModeToggle}
            checked={!isLightMode} 
          />
          <span className="slider"></span>
          <span className={`card-side ${!isLightMode ? 'darkmode' : ''}`}></span>
        </label>
      </div>


        
           <ConverterForm isLightMode={isLightMode} />
     
      </div>
  
  );
}

export default App;