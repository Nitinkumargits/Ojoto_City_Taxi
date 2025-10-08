import React from "react";

export default function FareSummary({
  distance,
  duration,
  fare,
  onConfirm,
  isLoading = false,
  tripType = "local",
}) {
  return (
    <div className="bg-white shadow-lg p-6 rounded-xl border border-gray-100">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Trip Summary</h2>
        <p className="text-gray-600">
          Review your trip details and confirm booking
        </p>
      </div>

      <div className="space-y-4 mb-6">
        <div className="flex justify-between items-center py-3 border-b border-gray-100">
          <span className="text-gray-600 font-medium">Trip Type:</span>
          <span className="font-semibold text-gray-900 capitalize flex items-center gap-2">
            {tripType === "airport" && "✈️ Airport"}
            {tripType === "intercity" && "🚌 Intercity"}
            {tripType === "local" && "🚗 Local"}
          </span>
        </div>
        <div className="flex justify-between items-center py-3 border-b border-gray-100">
          <span className="text-gray-600 font-medium">Distance:</span>
          <span className="font-semibold text-gray-900">{distance} km</span>
        </div>
        <div className="flex justify-between items-center py-3 border-b border-gray-100">
          <span className="text-gray-600 font-medium">Duration:</span>
          <span className="font-semibold text-gray-900">{duration}</span>
        </div>
        <div className="flex justify-between items-center py-3 bg-green-50 rounded-lg px-4">
          <span className="text-green-800 font-semibold text-lg">
            Total Fare:
          </span>
          <span className="text-2xl font-bold text-green-600">₦{fare}</span>
        </div>
      </div>

      <button
        onClick={onConfirm}
        disabled={isLoading}
        className={`w-full py-4 rounded-lg font-semibold text-lg transition-all transform ${
          isLoading
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-blue-600 hover:bg-blue-700 hover:scale-105 shadow-lg"
        } text-white`}>
        {isLoading ? "🔄 Booking..." : "✅ Confirm Booking"}
      </button>
    </div>
  );
}
