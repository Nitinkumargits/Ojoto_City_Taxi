"use strict";

import { Trip, LocalTrip, AirportTrip, IntercityTrip } from "./Trip.js";

class TaxiApp {
  #map;
  #mapZoomLevel = 13;
  #trips = [];
  #currentTrip = null;

  constructor() {
    this._getPosition();
    this._getLocalStorage();
  }

  _getPosition() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(this._loadMap.bind(this), () => {
        console.log("Could not get your position, using default location");
        this._loadMap({ coords: { latitude: 6.0584, longitude: 6.8497 } });
      });
    }
  }

  async _loadMap(position) {
    const { latitude, longitude } = position.coords;
    const coords = [latitude, longitude];

    // Dynamically import Leaflet
    const L = await import("leaflet");

    this.#map = L.default.map("map").setView(coords, this.#mapZoomLevel);

    L.default
      .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
        minZoom: 1,
        subdomains: ["a", "b", "c"],
      })
      .addTo(this.#map);

    // Render existing trips
    this.#trips.forEach((trip) => {
      this._renderTripMarker(trip);
    });
  }

  createTrip(
    origin,
    destination,
    distance,
    duration,
    tripType = "local",
    additionalData = {}
  ) {
    let trip;

    switch (tripType) {
      case "airport":
        trip = new AirportTrip(
          origin,
          destination,
          distance,
          duration,
          0,
          additionalData.flightTime
        );
        trip.calculateAirportFare();
        break;
      case "intercity":
        trip = new IntercityTrip(
          origin,
          destination,
          distance,
          duration,
          0,
          additionalData.returnTrip
        );
        trip.calculateIntercityFare();
        break;
      default:
        trip = new LocalTrip(
          origin,
          destination,
          distance,
          duration,
          0,
          additionalData.pickupTime
        );
        trip.calculateFare();
    }

    this.#currentTrip = trip;
    this.#trips.push(trip);
    this._setLocalStorage();
    return trip;
  }

  _renderTripMarker(trip) {
    if (!this.#map) return;

    import("leaflet").then((L) => {
      const icon = this._createTripIcon(trip.type);

      L.default
        .marker(trip.coords || [6.0584, 6.8497], { icon })
        .addTo(this.#map)
        .bindPopup(
          L.default.popup({
            maxWidth: 250,
            minWidth: 100,
            autoClose: false,
            closeOnClick: false,
            className: `${trip.type}-popup`,
          })
        )
        .setPopupContent(this._getPopupContent(trip))
        .openPopup();
    });
  }

  _createTripIcon(tripType) {
    const colors = {
      local: "#3B82F6",
      airport: "#EF4444",
      intercity: "#10B981",
    };

    const icons = {
      local: "🚗",
      airport: "✈️",
      intercity: "🚌",
    };

    return L.default.divIcon({
      className: "custom-div-icon",
      html: `<div style="
        background-color: ${colors[tripType]};
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 14px;
      ">${icons[tripType]}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
  }

  _getPopupContent(trip) {
    return `
      <div class="trip-popup">
        <h3>${trip.description}</h3>
        <p><strong>Distance:</strong> ${trip.distance} km</p>
        <p><strong>Duration:</strong> ${trip.duration} minutes</p>
        <p><strong>Fare:</strong> ₦${trip.fare}</p>
        <p><strong>Status:</strong> ${trip.status}</p>
      </div>
    `;
  }

  renderTripList(trip) {
    const tripHtml = `
      <div class="trip-item trip--${trip.type}" data-id="${trip.id}">
        <h3 class="trip-title">${trip.description}</h3>
        <div class="trip-details">
          <span class="trip-icon">${this._getTripIcon(trip.type)}</span>
          <span class="trip-value">${trip.distance}</span>
          <span class="trip-unit">km</span>
        </div>
        <div class="trip-details">
          <span class="trip-icon">⏱</span>
          <span class="trip-value">${trip.duration}</span>
          <span class="trip-unit">min</span>
        </div>
        <div class="trip-details">
          <span class="trip-icon">💰</span>
          <span class="trip-value">₦${trip.fare}</span>
          <span class="trip-unit">fare</span>
        </div>
        <div class="trip-details">
          <span class="trip-icon">📊</span>
          <span class="trip-value">${trip.status}</span>
          <span class="trip-unit">status</span>
        </div>
      </div>
    `;
    return tripHtml;
  }

  _getTripIcon(tripType) {
    const icons = {
      local: "🚗",
      airport: "✈️",
      intercity: "🚌",
    };
    return icons[tripType] || "🚗";
  }

  getCurrentTrip() {
    return this.#currentTrip;
  }

  getAllTrips() {
    return this.#trips;
  }

  getTripById(id) {
    return this.#trips.find((trip) => trip.id === id);
  }

  updateTripStatus(id, status) {
    const trip = this.getTripById(id);
    if (trip) {
      trip.updateStatus(status);
      this._setLocalStorage();
    }
  }

  _setLocalStorage() {
    localStorage.setItem("taxiTrips", JSON.stringify(this.#trips));
  }

  _getLocalStorage() {
    const data = JSON.parse(localStorage.getItem("taxiTrips"));
    if (!data) return;
    this.#trips = data;
  }

  reset() {
    localStorage.removeItem("taxiTrips");
    this.#trips = [];
    this.#currentTrip = null;
  }
}

export default TaxiApp;

