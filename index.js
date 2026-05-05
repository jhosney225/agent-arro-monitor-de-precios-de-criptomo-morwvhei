
```javascript
const Anthropic = require("@anthropic-ai/sdk");
const crypto = require("crypto");
const fs = require("fs");

const client = new Anthropic();

// Simulated cryptocurrency prices database
const priceDatabase = {
  BTC: 45000,
  ETH: 2500,
  BNB: 350,
  XRP: 0.5,
  ADA: 0.35,
};

// User alerts storage
const alertsDatabase = {};

// Mock API prices (slightly different from DB to simulate real changes)
const getMockPrices = () => ({
  BTC: priceDatabase.BTC + Math.random() * 2000 - 1000,
  ETH: priceDatabase.ETH + Math.random() * 200 - 100,
  BNB: priceDatabase.BNB + Math.random() * 50 - 25,
  XRP: priceDatabase.XRP + Math.random() * 0.1 - 0.05,
  ADA: priceDatabase.ADA + Math.random() * 0.05 - 0.025,
});

// Tool definitions for Claude
const tools = [
  {
    name: "get_crypto_prices",
    description:
      "Get current prices of cryptocurrencies. Returns prices for BTC, ETH, BNB, XRP, and ADA.",
    input_schema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "set_price_alert",
    description:
      "Set a price alert for a cryptocurrency. Alerts will trigger when the price crosses the threshold.",
    input_schema: {
      type: "object",
      properties: {
        crypto: {
          type: "string",
          description: "Cryptocurrency symbol (BTC, ETH, BNB, XRP, ADA)",
        },
        threshold_price: {
          type: "number",
          description: "Price threshold for the alert",
        },
        alert_type: {
          type: "string",
          enum: ["above", "below"],
          description: "Trigger alert when price goes above or below threshold",
        },
      },
      required: ["crypto", "threshold_price", "alert_type"],
    },
  },
  {
    name: "get_alerts",
    description: "Get all active price alerts for a specific user",
    input_schema: {
      type: "object",
      properties: {
        user_id: {
          type: "string",
          description: "User identifier",
        },
      },
      required: ["user_id"],
    },
  },
  {
    name: "check_alerts",
    description:
      "Check if any alerts should be triggered based on current prices",
    input_schema: {
      type: "object",
      properties: {
        user_id: {
          type: "string",
          description: "User identifier",
        },
      },
      required: ["user_id"],
    },
  },
  {
    name: "remove_alert",
    description: "Remove a specific price alert",
    input_schema: {
      type: "object",
      properties: {
        user_id: {
          type: "string",
          description: "User identifier",
        },
        alert_id: {
          type: "string",
          description: "Alert identifier to remove",
        },
      },
      required: ["user_id", "alert_id"],
    },
  },
];

// Tool execution functions
const executeGetCryptoPrices = () => {
  const prices = getMockPrices();
  return {
    timestamp: new Date().toISOString(),
    prices: Object.entries(prices).map(([symbol, price]) => ({
      symbol,
      price: parseFloat(price.toFixed(2)),
    })),
  };
};

const executeSetPriceAlert = (crypto, threshold_price, alert_type, userId) => {
  if (!alertsDatabase[userId]) {
    alertsDatabase[userId] = [];
  }

  const alertId = crypto.randomBytes(8).toString("hex");
  const alert = {
    id: alertId,
    crypto,
    threshold_price,
    alert_type,
    created_at: new Date().toISOString(),
    triggered: false,
  };

  alertsDatabase[userId].push(alert);

  return {
    success: true,
    message: `Alert set for ${crypto} at ${threshold_price} (${alert_type})`,
    alert_id: alertId,
  };
};

const executeGetAlerts = (userId) => {
  const userAlerts = alertsDatabase[userId] || [];
  return {
    user_id: userId,
    alert_count: userAlerts.length,
    alerts: userAlerts.map((alert) => ({
      id: alert.id,
      crypto: alert.crypto,
      threshold_price: alert.threshold_price,
      alert_type: alert.alert_type,
      triggered: alert.triggered,
      created_at: alert.created_at,
    })),
  };
};

const executeCheckAlerts = (userId) => {
  const userAlerts = alertsDatabase[userId] || [];
  const currentPrices = getMockPrices();
  const triggeredAlerts = [];

  userAlerts.forEach((alert) => {
    const currentPrice = currentPrices[alert.crypto];
    if (!currentPrice) return;

    let shouldTrigger = false;
    if (alert.alert_type === "above" && currentPrice >= alert.threshold_price) {
      shouldTrigger = true;
    } else if (
      alert.alert_type === "below" &&
      currentPrice <= alert.threshold_price
    ) {
      shouldTrigger = true;
    }

    if (shouldTrigger && !alert.triggered) {
      alert.triggered = true;
      triggeredAlerts.push({
        alert_id: alert.id,
        crypto: alert.crypto,
        threshold_price: alert