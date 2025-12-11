import axios from "axios";

// OSRM - бесплатный OpenStreetMap Routing Machine
const OSRM_URL = "https://router.project-osrm.org/route/v1/driving";

export interface Point {
  lat: number;
  lon: number;
}

/**
 * Расчёт расстояния между двумя точками через OSRM (OpenStreetMap)
 * Возвращает расстояние в километрах по автомобильному маршруту
 */
export const fetchDistanceKm = async (origin: Point, destination: Point): Promise<number | null> => {
  try {
    // OSRM формат: /route/v1/driving/lon1,lat1;lon2,lat2
    const url = `${OSRM_URL}/${origin.lon},${origin.lat};${destination.lon},${destination.lat}`;
    
    const { data } = await axios.get(url, {
      params: {
        overview: "false", // Не нужна геометрия маршрута
        alternatives: "false",
      },
    });

    // OSRM возвращает расстояние в метрах
    const distanceMeters = data?.routes?.[0]?.distance;
    
    if (typeof distanceMeters === "number") {
      return distanceMeters / 1000; // Конвертируем в километры
    }
    
    return null;
  } catch (error) {
    console.error("OSRM distance calculation error:", error);
    return null;
  }
};
