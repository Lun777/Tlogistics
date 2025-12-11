import { useEffect, useMemo, useState } from "react";
import { AutoComplete, Input } from "antd";

import { fetchGeoSuggestions, geocodeAddress, GeoSuggestion } from "../api/geosuggest";

interface GeoSuggestInputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  onSelectSuggestion?: (suggestion: GeoSuggestion) => void;
  onValueChange?: (value: string) => void;
}

const GeoSuggestInput = ({
  value,
  onChange,
  placeholder,
  onSelectSuggestion,
  onValueChange,
}: GeoSuggestInputProps) => {
  const [searchText, setSearchText] = useState(value ?? "");
  const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
  const [suggestions, setSuggestions] = useState<GeoSuggestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSearchText(value ?? "");
  }, [value]);

  const debouncedFetch = useMemo(() => {
    let timeout: ReturnType<typeof setTimeout>;
    return (text: string) => {
      clearTimeout(timeout);
      timeout = setTimeout(async () => {
        setLoading(true);
        try {
          const suggestions: GeoSuggestion[] = await fetchGeoSuggestions(text);
          setSuggestions(suggestions);
          setOptions(
            suggestions.map((s) => ({
              value: s.fullAddress,
              label: s.fullAddress,
            })),
          );
        } finally {
          setLoading(false);
        }
      }, 350);
    };
  }, []);

  const handleSearch = (text: string) => {
    setSearchText(text);
    debouncedFetch(text);
  };

  const handleSelect = async (val: string) => {
    setSearchText(val);
    onChange?.(val);
    onValueChange?.(val);

    const suggestion = suggestions.find((s) => s.fullAddress === val);
    
    if (suggestion) {
      // Если координаты уже есть в suggestion - используем их
      if (suggestion.position) {
        onSelectSuggestion?.(suggestion);
      } else {
        // Иначе делаем геокодирование
        setLoading(true);
        try {
          const position = await geocodeAddress(val);
          onSelectSuggestion?.({
            ...suggestion,
            position: position ?? undefined,
          });
        } finally {
          setLoading(false);
        }
      }
    } else {
      // Если suggestion не найден, пробуем геокодировать введённый текст
      setLoading(true);
      try {
        const position = await geocodeAddress(val);
        onSelectSuggestion?.({
          title: val,
          fullAddress: val,
          position: position ?? undefined,
        });
      } finally {
        setLoading(false);
      }
    }
  };

  const handleChange = (text: string) => {
    setSearchText(text);
    onChange?.(text);
    onValueChange?.(text);
  };

  return (
    <AutoComplete
      options={options}
      value={searchText}
      onSearch={handleSearch}
      onSelect={handleSelect}
      onChange={handleChange}
      style={{ width: "100%" }}
      notFoundContent={loading ? "Загрузка..." : "Ничего не найдено"}
    >
      <Input placeholder={placeholder} />
    </AutoComplete>
  );
};

export default GeoSuggestInput;
