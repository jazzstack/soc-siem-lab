'use strict';

class AlertStore {
  constructor() {
    this.alerts = [];
    this.events = [];
  }

  addEvents(events) {
    this.events.push(...events);
  }

  addAlerts(alerts) {
    for (const alert of alerts) {
      if (!this.alerts.some((item) => item.id === alert.id)) {
        this.alerts.push(alert);
      }
    }
  }

  listAlerts() {
    return [...this.alerts].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  }

  listEvents(limit = 200) {
    const events = [...this.events].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
    return events.slice(0, limit);
  }

  clear() {
    this.alerts = [];
    this.events = [];
  }
}

module.exports = { AlertStore };
