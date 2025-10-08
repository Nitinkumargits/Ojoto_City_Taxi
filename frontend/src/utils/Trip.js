"use strict";

class Trip {
  date = new Date();
  id = (Date.now() + "").slice(-10);
  status = "pending"; // pending, confirmed, in-progress, completed, cancelled

  constructor(origin, destination, distance, duration, fare) {
    this.origin = origin;
    this.destination = destination;
    this.distance = distance; // in km
    this.duration = duration; // in minutes
    this.fare = fare; // in Naira
    this._setDescription();
  }

  _setDescription() {
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    this.description = `Trip from ${this.origin} to ${this.destination} on ${
      months[this.date.getMonth()]
    } ${this.date.getDate()}`;
  }

  updateStatus(newStatus) {
    this.status = newStatus;
  }

  calculateFare(baseFare = 200, perKmRate = 500) {
    this.fare = baseFare + perKmRate * this.distance;
    return this.fare;
  }
}

class LocalTrip extends Trip {
  type = "local";

  constructor(origin, destination, distance, duration, fare, pickupTime) {
    super(origin, destination, distance, duration, fare);
    this.pickupTime = pickupTime;
    this.estimatedArrival = this._calculateArrival();
  }

  _calculateArrival() {
    const arrival = new Date(this.pickupTime);
    arrival.setMinutes(arrival.getMinutes() + this.duration);
    return arrival;
  }
}

class AirportTrip extends Trip {
  type = "airport";

  constructor(origin, destination, distance, duration, fare, flightTime) {
    super(origin, destination, distance, duration, fare);
    this.flightTime = flightTime;
    this.airportFee = 1000; // Additional airport fee
    this.fare += this.airportFee;
  }

  calculateAirportFare(baseFare = 200, perKmRate = 500) {
    this.fare = baseFare + perKmRate * this.distance + this.airportFee;
    return this.fare;
  }
}

class IntercityTrip extends Trip {
  type = "intercity";

  constructor(
    origin,
    destination,
    distance,
    duration,
    fare,
    returnTrip = false
  ) {
    super(origin, destination, distance, duration, fare);
    this.returnTrip = returnTrip;
    this.intercityRate = 800; // Higher rate for intercity
  }

  calculateIntercityFare(baseFare = 300, perKmRate = 800) {
    this.fare = baseFare + perKmRate * this.distance;
    return this.fare;
  }
}

export { Trip, LocalTrip, AirportTrip, IntercityTrip };

