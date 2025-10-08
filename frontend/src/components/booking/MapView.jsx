import React, { useEffect, useRef, useState, useCallback } from "react";

// Ojoto fallback coords
const fallbackCenter = [6.0584, 6.8497];

export default function MapView({ origin, destination, onTripCreated }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const isInitializedRef = useRef(false);
  const lastTripRef = useRef(null);
  const [center, setCenter] = useState(fallbackCenter);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Try to get user's location on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCenter([pos.coords.latitude, pos.coords.longitude]);
        },
        () => {
          setCenter(fallbackCenter);
        }
      );
    }
  }, []);

  // Initialize map
  const initializeMap = useCallback(() => {
    if (!mapRef.current || isInitializedRef.current || !window.L) {
      return;
    }

    try {
      const L = window.L;

      // Check if container already has a map
      if (mapRef.current._leaflet_id) {
        return;
      }

      // Create map with basic options
      const map = L.map(mapRef.current, {
        center: center,
        zoom: 13,
        zoomControl: true,
        attributionControl: true,
      });

      mapInstanceRef.current = map;
      isInitializedRef.current = true;

      // Add tile layer
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
        minZoom: 1,
        subdomains: ["a", "b", "c"],
      }).addTo(map);

      // Create custom icon function
      const createCustomIcon = (color, label) => {
        return L.divIcon({
          className: "custom-div-icon",
          html: `<div style="
            background-color: ${color};
            width: 40px;
            height: 40px;
            border-radius: 50%;
            border: 4px solid white;
            box-shadow: 0 4px 8px rgba(0,0,0,0.4);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 16px;
            cursor: pointer;
            transition: transform 0.2s ease;
          ">${label}</div>`,
          iconSize: [40, 40],
          iconAnchor: [20, 20],
        });
      };

      // Store icon function for later use
      mapInstanceRef.current.createCustomIcon = createCustomIcon;

      // Ensure map is properly sized and loaded
      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
          mapInstanceRef.current.setView(center, 13);
        }
        setMapLoaded(true);
      }, 500);
    } catch (error) {
      console.error("Error initializing map:", error);
    }
  }, [center]);

  // Initialize map
  useEffect(() => {
    const timer = setTimeout(() => {
      initializeMap();
    }, 100);

    return () => clearTimeout(timer);
  }, [initializeMap]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (mapInstanceRef.current) {
        setTimeout(() => {
          mapInstanceRef.current.invalidateSize();
        }, 100);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Update markers when origin/destination changes
  useEffect(() => {
    if (
      mapInstanceRef.current &&
      mapLoaded &&
      origin &&
      destination &&
      window.L
    ) {
      const L = window.L;

      console.log("Adding markers:", { origin, destination });

      // Clear existing markers
      markersRef.current.forEach((marker) => {
        mapInstanceRef.current.removeLayer(marker);
      });
      markersRef.current = [];

      // Add origin marker
      const originMarker = L.marker([origin.lat, origin.lng], {
        icon: mapInstanceRef.current.createCustomIcon("#3B82F6", "P"),
      }).addTo(mapInstanceRef.current);

      originMarker.bindPopup(`
        <div style="text-align: center;">
          <strong>🚗 Pickup Location</strong><br>
          <small>Lat: ${origin.lat.toFixed(4)}, Lng: ${origin.lng.toFixed(
        4
      )}</small>
        </div>
      `);
      markersRef.current.push(originMarker);

      // Add destination marker
      const destMarker = L.marker([destination.lat, destination.lng], {
        icon: mapInstanceRef.current.createCustomIcon("#EF4444", "D"),
      }).addTo(mapInstanceRef.current);

      destMarker.bindPopup(`
        <div style="text-align: center;">
          <strong>🏁 Drop Location</strong><br>
          <small>Lat: ${destination.lat.toFixed(
            4
          )}, Lng: ${destination.lng.toFixed(4)}</small>
        </div>
      `);
      markersRef.current.push(destMarker);

      // If both origin and destination exist, fit map to show both
      if (origin && destination) {
        const group = new L.FeatureGroup(markersRef.current);
        mapInstanceRef.current.fitBounds(group.getBounds().pad(0.1));
      }

      console.log("Markers added successfully:", markersRef.current.length);
    }
  }, [origin?.lat, origin?.lng, destination?.lat, destination?.lng, mapLoaded]);

  // Create trip when both locations are available
  useEffect(() => {
    if (origin && destination && onTripCreated) {
      // Create a unique key for this trip to prevent duplicate creation
      const tripKey = `${origin.lat},${origin.lng}-${destination.lat},${destination.lng}`;

      // Skip if we already created a trip for these coordinates
      if (lastTripRef.current === tripKey) {
        return;
      }

      lastTripRef.current = tripKey;

      // Calculate distance using Haversine formula (simplified)
      const R = 6371; // Earth's radius in kilometers
      const dLat = ((destination.lat - origin.lat) * Math.PI) / 180;
      const dLon = ((destination.lng - origin.lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((origin.lat * Math.PI) / 180) *
          Math.cos((destination.lat * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;

      // Estimate duration based on distance (assuming average speed of 30 km/h in city)
      const duration = Math.round(distance * 2); // 2 minutes per km

      // Determine trip type based on destination coordinates or name
      let tripType = "local";
      let fare = 200 + 500 * distance; // Base fare + per km rate

      // Check if it's an airport trip (based on distance or coordinates)
      if (distance > 10) {
        tripType = "airport";
        fare = 200 + 500 * distance + 1000; // Airport fee
      } else if (distance > 20) {
        tripType = "intercity";
        fare = 300 + 800 * distance; // Higher intercity rate
      }

      // Create a trip object
      const trip = {
        id: Date.now().toString(),
        origin: origin,
        destination: destination,
        distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
        duration: duration,
        type: tripType,
        fare: Math.round(fare),
        status: "pending",
        date: new Date(),
      };

      onTripCreated(trip);
    }
  }, [
    origin?.lat,
    origin?.lng,
    destination?.lat,
    destination?.lng,
    onTripCreated,
  ]);

  // Cleanup map on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      markersRef.current = [];
      isInitializedRef.current = false;
    };
  }, []);

  return (
    <div
      ref={mapRef}
      className="map-container"
      style={{
        width: "100%",
        height: "100%",
        minHeight: "400px",
        position: "relative",
        zIndex: 1,
        backgroundColor: "#f8f9fa",
      }}
      key="map-container"
    />
  );
}
