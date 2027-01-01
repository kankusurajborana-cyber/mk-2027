import React, { useEffect, useRef, useState } from 'react';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import type { TravelPlace } from '../../types/lifeos';
import { ThreeFallbackGlobe } from './ThreeFallbackGlobe';

interface CesiumEarthProps {
  places: TravelPlace[];
  selectedPlace: TravelPlace | null;
  homeLat: number;
  homeLng: number;
  autoRotate: boolean;
  showRoutes: boolean;
  onSelectPlace: (place: TravelPlace) => void;
}

export const CesiumEarth: React.FC<CesiumEarthProps> = ({
  places,
  selectedPlace,
  homeLat,
  homeLng,
  autoRotate,
  showRoutes,
  onSelectPlace,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const [cesiumFailed, setCesiumFailed] = useState(false);
  const onSelectRef = useRef(onSelectPlace);
  onSelectRef.current = onSelectPlace;

  // Initialize Cesium Viewer once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ionToken = import.meta.env.VITE_CESIUM_ION_TOKEN?.trim();
    if (ionToken) {
      Cesium.Ion.defaultAccessToken = ionToken;
    }

    let viewer: Cesium.Viewer;
    try {
      const imageryProvider = new Cesium.UrlTemplateImageryProvider({
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        credit: 'Esri World Imagery',
        maximumLevel: 18,
      });

      viewer = new Cesium.Viewer(el, {
        baseLayer: new Cesium.ImageryLayer(imageryProvider),
        baseLayerPicker: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        navigationHelpButton: false,
        animation: false,
        timeline: false,
        fullscreenButton: false,
        infoBox: false,
        selectionIndicator: false,
        shouldAnimate: true,
        requestRenderMode: false,
      });

      // Cinematic atmosphere & space lighting
      viewer.scene.globe.enableLighting = true;
      viewer.scene.globe.atmosphereLightIntensity = 8.0;
      if (viewer.scene.skyAtmosphere) {
        viewer.scene.skyAtmosphere.show = true;
      }
      viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#06080D');

      // Subtle boundaries/labels overlay via OSM/Carto dark-only labels
      try {
        const labelsLayer = new Cesium.UrlTemplateImageryProvider({
          url: 'https://basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}.png',
          maximumLevel: 18,
        });
        viewer.imageryLayers.addImageryProvider(labelsLayer);
      } catch {
        // Optional label layer
      }

      // Click handler for entity pins
      const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
      handler.setInputAction((movement: { position: Cesium.Cartesian2 }) => {
        const picked = viewer.scene.pick(movement.position);
        if (Cesium.defined(picked) && picked.id?.properties?.placeData) {
          const place = picked.id.properties.placeData.getValue(Cesium.JulianDate.now()) as TravelPlace;
          if (place) {
            onSelectRef.current(place);
          }
        }
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      viewerRef.current = viewer;

      return () => {
        handler.destroy();
        if (!viewer.isDestroyed()) {
          viewer.destroy();
        }
        viewerRef.current = null;
      };
    } catch {
      setCesiumFailed(true);
      return;
    }
  }, []);

  // Gentle auto-rotation
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    const tick = () => {
      if (!autoRotate || selectedPlace) return;
      viewer.scene.camera.rotate(Cesium.Cartesian3.UNIT_Z, -0.0012);
    };

    const removeListener = viewer.clock.onTick.addEventListener(tick);
    return () => {
      removeListener();
    };
  }, [autoRotate, selectedPlace]);

  // Render glowing markers, country/city highlight rings, and animated travel routes
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    viewer.entities.removeAll();

    // Home marker
    viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(homeLng, homeLat, 1200),
      point: {
        pixelSize: 9,
        color: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.fromCssColorString('#38BDF8'),
        outlineWidth: 3,
      },
      label: {
        text: 'HOME',
        font: '600 10px JetBrains Mono, monospace',
        fillColor: Cesium.Color.WHITE,
        pixelOffset: new Cesium.Cartesian2(0, -16),
        showBackground: true,
        backgroundColor: Cesium.Color.fromCssColorString('rgba(9,11,16,0.75)'),
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 12000000),
      },
    });

    places.forEach((place) => {
      const hex =
        place.category === 'VISITED'
          ? '#34D399'
          : place.category === 'DREAM'
            ? '#E2B76E'
            : '#38BDF8';
      const color = Cesium.Color.fromCssColorString(hex);
      const isSelected = selectedPlace?.id === place.id;

      // Animated pulsing halo ring
      viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(place.lng, place.lat, 500),
        ellipse: {
          semiMajorAxis: new Cesium.CallbackProperty((time) => {
            const sec = Cesium.JulianDate.toDate(time || Cesium.JulianDate.now()).getTime() / 1000;
            const base = isSelected ? 110000 : 55000;
            return base + Math.sin(sec * 2.5) * (isSelected ? 35000 : 15000);
          }, false),
          semiMinorAxis: new Cesium.CallbackProperty((time) => {
            const sec = Cesium.JulianDate.toDate(time || Cesium.JulianDate.now()).getTime() / 1000;
            const base = isSelected ? 110000 : 55000;
            return base + Math.sin(sec * 2.5) * (isSelected ? 35000 : 15000);
          }, false),
          material: color.withAlpha(isSelected ? 0.35 : 0.18),
          outline: true,
          outlineColor: color.withAlpha(0.75),
        },
        point: {
          pixelSize: isSelected ? 15 : 10,
          color,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: isSelected ? 3 : 1.5,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: `${place.city}`,
          font: '600 12px Plus Jakarta Sans, sans-serif',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -20),
          showBackground: true,
          backgroundColor: Cesium.Color.fromCssColorString('rgba(9,11,16,0.72)'),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, isSelected ? 25000000 : 9500000),
        },
        properties: {
          placeData: place,
        },
      });

      // Great-circle arc from Home to Place
      if (showRoutes && (Math.abs(place.lat - homeLat) > 0.2 || Math.abs(place.lng - homeLng) > 0.2)) {
        const arcPositions: Cesium.Cartesian3[] = [];
        const steps = 42;
        const maxAlt = Math.min(1400000, Math.max(180000, place.distanceKm * 180));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const lat = homeLat + (place.lat - homeLat) * t;
          const lng = homeLng + (place.lng - homeLng) * t;
          const alt = Math.sin(Math.PI * t) * maxAlt;
          arcPositions.push(Cesium.Cartesian3.fromDegrees(lng, lat, alt));
        }

        viewer.entities.add({
          polyline: {
            positions: arcPositions,
            width: isSelected ? 3 : 1.6,
            material: new Cesium.PolylineGlowMaterialProperty({
              glowPower: 0.25,
              color: color.withAlpha(isSelected ? 0.95 : 0.45),
            }),
          },
        });
      }
    });
  }, [places, selectedPlace, homeLat, homeLng, showRoutes]);

  // Smooth flyTo selected location or reset to space view
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    if (selectedPlace) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(selectedPlace.lng, selectedPlace.lat, 85000),
        orientation: {
          heading: Cesium.Math.toRadians(12),
          pitch: Cesium.Math.toRadians(-52),
          roll: 0,
        },
        duration: 1.9,
      });
    }
  }, [selectedPlace]);

  if (cesiumFailed) {
    return (
      <ThreeFallbackGlobe
        places={places}
        selectedPlaceId={selectedPlace?.id}
        onSelectPlace={onSelectPlace}
      />
    );
  }

  return <div ref={containerRef} className="h-full w-full overflow-hidden rounded-2xl" />;
};
