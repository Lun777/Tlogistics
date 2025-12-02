import { useEffect, useMemo, useRef } from "react";
import { Card, Typography } from "antd";
import OlMap from "ol/Map";
import View from "ol/View";
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import OSM from "ol/source/OSM";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import { fromLonLat } from "ol/proj";
import Style from "ol/style/Style";
import CircleStyle from "ol/style/Circle";
import Fill from "ol/style/Fill";
import Stroke from "ol/style/Stroke";
import "ol/ol.css";

import { TrackingItem } from "../api/tracking";

interface DriverMapProps {
  items: TrackingItem[];
}

const DriverMap = ({ items }: DriverMapProps) => {
  const mapRef = useRef<OlMap | null>(null);
  const vectorRef = useRef<VectorSource | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const centerLatLon = useMemo(() => {
    if (items.length === 0) {
      return [55.751244, 37.618423] as [number, number];
    }
    const lat = items.reduce((acc, cur) => acc + cur.latitude, 0) / items.length;
    const lon = items.reduce((acc, cur) => acc + cur.longitude, 0) / items.length;
    return [lat, lon] as [number, number];
  }, [items]);

  const zoom = items.length ? 8 : 4;

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const vectorSource = new VectorSource();
    vectorRef.current = vectorSource;

    const markerStyle = new Style({
      image: new CircleStyle({
        radius: 8,
        fill: new Fill({ color: "rgba(255, 77, 79, 0.9)" }),
        stroke: new Stroke({ color: "#fff", width: 2 }),
      }),
    });

    const vectorLayer = new VectorLayer({
      source: vectorSource,
      style: markerStyle,
    });

    mapRef.current = new OlMap({
      target: containerRef.current,
      layers: [
        new TileLayer({
          source: new OSM(),
        }),
        vectorLayer,
      ],
      view: new View({
        center: fromLonLat([centerLatLon[1], centerLatLon[0]]),
        zoom,
      }),
    });

    return () => {
      mapRef.current?.setTarget(undefined);
      mapRef.current = null;
      vectorRef.current = null;
    };
  }, []); // init once

  useEffect(() => {
    if (!mapRef.current || !vectorRef.current) {
      return;
    }

    const view = mapRef.current.getView();
    view.setCenter(fromLonLat([centerLatLon[1], centerLatLon[0]]));
    view.setZoom(zoom);

    const vectorSource = vectorRef.current;
    vectorSource.clear(true);
    const features = items.map((item) => {
      const feature = new Feature({
        geometry: new Point(fromLonLat([item.longitude, item.latitude])),
        speed: item.speed,
        vehicleId: item.vehicle_id,
      });
      return feature;
    });
    vectorSource.addFeatures(features);
  }, [centerLatLon, zoom, items]);

  return (
    <Card
      bordered={false}
      style={{
        minHeight: 380,
        background: "linear-gradient(135deg, #1c233d, #0d1024)",
      }}
      headStyle={{ color: "#fff" }}
      title="Карта автопарка"
    >
      <div
        style={{
          height: 360,
          width: "100%",
          borderRadius: 12,
          overflow: "hidden",
        }}
        ref={containerRef}
      />

      {!items.length && (
        <div style={{ marginTop: 12 }}>
          <Typography.Text style={{ color: "#c7d6ff" }}>
            Нет активных ТС для отображения.
          </Typography.Text>
        </div>
      )}
    </Card>
  );
};

export default DriverMap;
