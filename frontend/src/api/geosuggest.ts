import axios from "axios";

const SUGGEST_URL = "https://suggest-maps.yandex.ru/v1/suggest";
const GEOCODE_URL = "https://geocode-maps.yandex.ru/1.x/";
const API_KEY = import.meta.env.VITE_YMAPS_SUGGEST_API_KEY || import.meta.env.VITE_YMAPS_API_KEY;
const JS_API_KEY = import.meta.env.VITE_YMAPS_JS_API_KEY || API_KEY;

export interface GeoSuggestion {
  title: string;
  subtitle?: string;
  fullAddress: string;
  position?: {
    lat: number;
    lon: number;
  };
}

/**
 * Геокодирование адреса - получение координат по текстовому адресу
 */
export const geocodeAddress = async (address: string): Promise<{ lat: number; lon: number } | null> => {
  if (!address || address.trim().length < 3) {
    return null;
  }

  const apiKey = JS_API_KEY || API_KEY;
  if (!apiKey) {
    console.warn("Yandex Maps API key is not set");
    return null;
  }

  try {
    const { data } = await axios.get(GEOCODE_URL, {
      params: {
        apikey: apiKey,
        geocode: address,
        format: "json",
        results: 1,
      },
    });

    const geoObject = data?.response?.GeoObjectCollection?.featureMember?.[0]?.GeoObject;
    const pos = geoObject?.Point?.pos;
    
    if (pos) {
      const [lon, lat] = pos.split(" ").map(Number);
      if (!isNaN(lat) && !isNaN(lon)) {
        return { lat, lon };
      }
    }
    return null;
  } catch (error) {
    console.error("Geocoding error:", error);
    return null;
  }
};

export const fetchGeoSuggestions = async (text: string): Promise<GeoSuggestion[]> => {
  if (!text || text.trim().length < 3) {
    return [];
  }

  if (!API_KEY) {
    console.warn("Yandex Maps API key (VITE_YMAPS_API_KEY) is not set");
    return [];
  }

  try {
    const { data } = await axios.get(SUGGEST_URL, {
      params: {
        apikey: API_KEY,
        text,
        lang: "ru_RU",
        types: "geo",
        results: 8,
      },
    });

    const items = data?.results ?? [];
    return items
      .map((item: any) => {
        const title = item.title?.text ?? "";
        const subtitle = item.subtitle?.text;
        const fullAddress = [title, subtitle].filter(Boolean).join(", ");
        const position = item.position ?? item?.display?.coordinates;
        const lat = position?.lat ?? position?.latitude ?? position?.[1];
        const lon = position?.lon ?? position?.longitude ?? position?.[0];
        return {
          title,
          subtitle,
          fullAddress,
          position:
            typeof lat === "number" && typeof lon === "number"
              ? { lat, lon }
              : undefined,
        };
      })
      .filter((s: GeoSuggestion) => s.fullAddress);
  } catch (error) {
    console.error("Suggest API error:", error);
    return [];
  }
};
