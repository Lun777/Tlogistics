import axios from "axios";

const API_URL = "https://suggest-maps.yandex.ru/v1/suggest";
const API_KEY = import.meta.env.VITE_YMAPS_SUGGEST_API_KEY || import.meta.env.VITE_YMAPS_API_KEY;

export interface GeoSuggestion {
  title: string;
  subtitle?: string;
  fullAddress: string;
  position?: {
    lat: number;
    lon: number;
  };
}

export const fetchGeoSuggestions = async (text: string): Promise<GeoSuggestion[]> => {
  if (!text || text.trim().length < 3) {
    return [];
  }

  if (!API_KEY) {
    console.warn("Yandex Maps API key (VITE_YMAPS_API_KEY) is not set");
    return [];
  }

  const { data } = await axios.get(API_URL, {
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
      const point = item?.uri?.includes("ymapsbm") ? item?.uri : null;
      const position = item.position ?? item?.display?.coordinates;
      const lat = position?.lat ?? position?.latitude ?? position?.[1];
      const lon = position?.lon ?? position?.longitude ?? position?.[0];
      return {
        title,
        subtitle,
        fullAddress,
        position:
          typeof lat === "number" && typeof lon === "number"
            ? {
                lat,
                lon,
              }
            : undefined,
      };
    })
    .filter((s: GeoSuggestion) => s.fullAddress);
};
