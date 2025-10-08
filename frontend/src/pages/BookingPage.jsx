import React, { useState, useCallback } from "react";
import BookingForm from "../components/booking/BookingForm";
import MapView from "../components/booking/MapView";
import FareSummary from "../components/booking/FareSummary";

export default function BookingPage() {
  const [tripData, setTripData] = useState(null);
  const [currentTrip, setCurrentTrip] = useState(null);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Handle trip data from BookingForm
  const handleTripData = (data) => {
    setTripData(data);
    // Clear any previous trip
    setCurrentTrip(null);
    setMessage("");
  };

  // Handle trip creation from MapView
  const handleTripCreated = useCallback((trip) => {
    setCurrentTrip(trip);
    // Update tripData with the trip information
    setTripData((prevTripData) => {
      if (prevTripData) {
        return {
          ...prevTripData,
          distance: trip.distance,
          duration: trip.duration,
          fare: trip.fare,
        };
      }
      return prevTripData;
    });
  }, []);

  // Send booking to Flask backend
  const handleBooking = async () => {
    if (!tripData || !currentTrip) return;

    setIsLoading(true);
    setMessage("");

    try {
      const token = localStorage.getItem("ojoto_token");

      if (!token) {
        setMessage("❌ Please login first to book a trip.");
        setIsLoading(false);
        return;
      }

      const res = await fetch("http://localhost:5000/api/trips", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          origin_address: currentTrip.origin,
          dest_address: currentTrip.destination,
          distance_km: currentTrip.distance,
          fare: currentTrip.fare,
          trip_type: currentTrip.type,
          trip_id: currentTrip.id,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage("✅ Trip booked successfully!");
        // Update trip status
        currentTrip.updateStatus("confirmed");
        // Clear the form after successful booking
        setTripData(null);
        setCurrentTrip(null);
      } else {
        setMessage(
          `❌ Error: ${data.error || data.msg || "Failed to book trip"}`
        );
      }
    } catch (err) {
      setMessage("❌ Server error. Please try again.");
      console.error("Booking error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Book Your Ride
          </h1>
          <p className="text-gray-600">
            Enter your pickup and destination to get started
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left side: Form + Fare Summary */}
          <div className="space-y-6">
            <BookingForm onTripReady={handleTripData} />
            {tripData && (
              <FareSummary
                distance={tripData.distance}
                duration={tripData.duration}
                fare={tripData.fare}
                onConfirm={handleBooking}
                isLoading={isLoading}
                tripType={currentTrip?.type || "local"}
              />
            )}
            {message && (
              <div
                className={`p-4 rounded-lg text-center ${
                  message.includes("✅")
                    ? "bg-green-100 text-green-800 border border-green-200"
                    : "bg-red-100 text-red-800 border border-red-200"
                }`}>
                {message}
              </div>
            )}
          </div>

          {/* Right side: Map */}
          <div className="lg:sticky lg:top-8">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Trip Route
              </h2>
              <p className="text-sm text-gray-600">
                View your pickup and destination on the map
              </p>
            </div>
            <div
              className="h-[500px] w-full rounded-lg border border-gray-200 shadow-lg bg-white overflow-hidden"
              style={{ position: "relative" }}>
              <MapView
                origin={tripData?.originCoords}
                destination={tripData?.destCoords}
                onTripCreated={handleTripCreated}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
