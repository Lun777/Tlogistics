import { useEffect, useMemo, useState } from "react";
import { AutoComplete, Input } from "antd";

import { fetchGeoSuggestions, GeoSuggestion } from "../api/geosuggest";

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

  const handleSelect = (val: string) => {
    const suggestion = suggestions.find((s) => s.fullAddress === val);
    if (suggestion) {
      onSelectSuggestion?.(suggestion);
    }
    onChange?.(val);
    onValueChange?.(val);
    setSearchText(val);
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
