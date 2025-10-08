import React, { useState } from "react";

export default function BookingForm({ onTripReady }) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");

  // Geocode address to coordinates using Nominatim API
  const geocodeAddress = async (address) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          address + ", Nigeria"
        )}&limit=1&addressdetails=1`
      );
      const data = await response.json();

      if (data && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          display_name: data[0].display_name,
        };
      }
      return null;
    } catch (error) {
      console.error("Geocoding error:", error);
      return null;
    }
  };

  // Calculate distance using Haversine formula
  const calculateDistance = async () => {
    if (!origin || !destination) {
      alert("Please enter both pickup and destination locations");
      return;
    }

    // Show loading state
    const button = document.querySelector("button[onClick]");
    if (button) {
      button.textContent = "🔄 Getting locations...";
      button.disabled = true;
    }

    try {
      let originCoords, destCoords;

      // Handle current location
      if (
        origin.toLowerCase().includes("current") ||
        origin.toLowerCase().includes("my")
      ) {
        // Use current location
        originCoords = { lat: 6.0584, lng: 6.8497 };
      } else {
        // Geocode origin address
        const originData = await geocodeAddress(origin);
        if (originData) {
          originCoords = { lat: originData.lat, lng: originData.lng };
        } else {
          alert(
            "Could not find pickup location. Please try a more specific address."
          );
          return;
        }
      }

      // Geocode destination address
      const destData = await geocodeAddress(destination);
      if (destData) {
        destCoords = { lat: destData.lat, lng: destData.lng };
      } else {
        alert(
          "Could not find destination. Please try a more specific address."
        );
        return;
      }

      // Calculate real distance using Haversine formula
      const R = 6371; // Earth's radius in kilometers
      const dLat = ((destCoords.lat - originCoords.lat) * Math.PI) / 180;
      const dLon = ((destCoords.lng - originCoords.lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((originCoords.lat * Math.PI) / 180) *
          Math.cos((destCoords.lat * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const estimatedDistance = R * c;

      // Estimate duration based on distance (assuming average speed of 30 km/h in city)
      const durationMinutes = Math.round(estimatedDistance * 2); // 2 minutes per km
      const duration = `${durationMinutes}-${durationMinutes + 5} minutes`;

      // Calculate fare
      const baseFare = 200; // ₦200 base fare
      const perKmRate = 500; // ₦500 per km
      const totalFare = baseFare + perKmRate * estimatedDistance;

      onTripReady({
        origin: origin,
        destination: destination,
        originCoords: originCoords,
        destCoords: destCoords,
        distance: estimatedDistance.toFixed(2),
        duration: duration,
        fare: totalFare.toFixed(2),
      });
    } catch (error) {
      console.error("Error calculating distance:", error);
      alert("Error getting location data. Please try again.");
    } finally {
      // Reset button
      if (button) {
        button.textContent = "🚗 Calculate Fare";
        button.disabled = false;
      }
    }
  };

  // Use browser location for origin
  const useMyLocation = async () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          setOrigin("My Current Location");

          // If destination is provided, geocode it and calculate distance
          if (destination) {
            const destData = await geocodeAddress(destination);
            if (destData) {
              // Calculate real distance
              const R = 6371;
              const dLat = ((destData.lat - latitude) * Math.PI) / 180;
              const dLon = ((destData.lng - longitude) * Math.PI) / 180;
              const a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos((latitude * Math.PI) / 180) *
                  Math.cos((destData.lat * Math.PI) / 180) *
                  Math.sin(dLon / 2) *
                  Math.sin(dLon / 2);
              const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
              const distance = R * c;
              const durationMinutes = Math.round(distance * 2);
              const duration = `${durationMinutes}-${
                durationMinutes + 5
              } minutes`;
              const fare = (200 + 500 * distance).toFixed(2);

              onTripReady({
                origin: "My Current Location",
                originCoords: { lat: latitude, lng: longitude },
                destination: destination,
                destCoords: { lat: destData.lat, lng: destData.lng },
                distance: distance.toFixed(2),
                duration: duration,
                fare: fare,
              });
            } else {
              // Just show current location without destination
              onTripReady({
                origin: "My Current Location",
                originCoords: { lat: latitude, lng: longitude },
                destination: destination || null,
                destCoords: null,
                distance: null,
                duration: null,
                fare: null,
              });
            }
          } else {
            // Just show current location
            onTripReady({
              origin: "My Current Location",
              originCoords: { lat: latitude, lng: longitude },
              destination: null,
              destCoords: null,
              distance: null,
              duration: null,
              fare: null,
            });
          }
        },
        (error) => {
          console.error("Geolocation error:", error);
          alert(
            "Unable to get your location. Please enter pickup location manually."
          );
        }
      );
    } else {
      alert("Geolocation is not supported by this browser.");
    }
  };

  return (
    <div className="bg-white shadow-lg p-6 rounded-xl border border-gray-100">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Book Your Trip
        </h2>
        <p className="text-gray-600">
          Enter your pickup and destination details
        </p>
      </div>

      {/* Origin input */}
      <div className="mb-6">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Pickup Location
        </label>
        <input
          type="text"
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          placeholder="Enter pickup location (e.g., Lagos Island, Victoria Island, Ikeja)"
          className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        />
        <button
          onClick={useMyLocation}
          className="mt-3 inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
          📍 Use My Location
        </button>
      </div>

      {/* Destination input */}
      <div className="mb-6">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Destination
        </label>
        <input
          type="text"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="Enter destination (e.g., Murtala Muhammed Airport, Lagos University Teaching Hospital, Balogun Market)"
          className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        />
      </div>

      {/* Button */}
      <button
        onClick={calculateDistance}
        className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold text-lg transition-all transform hover:scale-105 shadow-lg">
        🚗 Calculate Fare
      </button>
    </div>
  );
}
