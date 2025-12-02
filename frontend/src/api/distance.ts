import axios from "axios";

const API_URL = "https://api.routing.yandex.net/v2/distancematrix";
const API_KEY = import.meta.env.VITE_YMAPS_SUGGEST_API_KEY || import.meta.env.VITE_YMAPS_API_KEY;

export interface Point {
  lat: number;
  lon: number;
}

export const fetchDistanceKm = async (origin: Point, destination: Point): Promise<number | null> => {
  if (!API_KEY) {
    console.warn("Yandex Maps API key (VITE_YMAPS_API_KEY) is not set");
    return null;
  }

  const params = {
    apikey: API_KEY,
    origins: `${origin.lat},${origin.lon}`,
    destinations: `${destination.lat},${destination.lon}`,
    mode: "driving",
  };

  const { data } = await axios.get(API_URL, { params });
  const matrix = data?.rows?.[0]?.elements?.[0];
  const distanceMeters = matrix?.distance?.value;
  if (typeof distanceMeters === "number") {
    return distanceMeters / 1000;
  }
  return null;
};
