import { useEffect, useState } from 'react';

export const useFavorites = () => {
  const [favorites, setFavorites] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [buttonText, setButtonText] = useState("Save Favorite");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editPairIndex, setEditPairIndex] = useState(null);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    const savedFavorites = JSON.parse(localStorage.getItem("favorites")) || [];
    setFavorites(savedFavorites);
  }, []);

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

  const handleSaveFavorite = (favoritePair) => {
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
        fav.fromCurrency === favoritePair.fromCurrency &&
        fav.toCurrency === favoritePair.toCurrency &&
        fav.amount === favoritePair.amount &&
        fav.commissionRate === favoritePair.commissionRate
    );

    if (!existingPair) {
      if (favorites) {
        const newName = generateUniqueName(`${favoritePair.fromCurrency}-${favoritePair.toCurrency}`);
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

  return {
    favorites,
    isFavorite,
    buttonText,
    isEditOpen,
    editValue,
    setEditValue,
    handleEditFavorite,
    handleEditSave,
    handleEditCancel,
    handleSaveFavorite,
    handleDeleteFavorite,
  };
};
