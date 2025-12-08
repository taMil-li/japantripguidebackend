const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());
const port = process.env.PORT || 5000;

let pricesCollection;
let vietnamPricesCollection;
let mongoClient;

const initMongo = async () => {
  try {
    mongoClient = new MongoClient(process.env.MONGODB_URI);
    await mongoClient.connect();
    console.log("Connected to MongoDB successfully");

    const db = mongoClient.db(process.env.MONGODB_NAME);

    // Discover existing collections and pick the correct ones case-insensitively
    const cols = await db.listCollections().toArray();
    const names = cols.map((c) => c.name.toLowerCase());

    const pricesName = names.includes('prices') ? cols[names.indexOf('prices')].name : 'Prices';
    const vietnamName = names.includes('pricesvietnamguide') ? cols[names.indexOf('pricesvietnamguide')].name : 'PricesVietnamGuide';

    pricesCollection = db.collection(pricesName);
    vietnamPricesCollection = db.collection(vietnamName);

    console.log('Using collections:', { pricesName, vietnamName });
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    throw error;
  }
};

app.get("/get-expenses", async (req, res) => {
  try {
    await initMongo();
    const expenses = await pricesCollection.find({}).toArray();

    res.status(200).json({
      success: true,
      data: expenses,
      count: expenses.length,
    });

  } catch (error) {
    console.error("Error fetching expenses:", error.message);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to fetch expenses",
    });
  }
});

app.get("/get-vietnam-expenses", async (req, res) => {
  try {
    await initMongo();
    const expenses = await vietnamPricesCollection.find({}).toArray();

    res.status(200).json({
      success: true,
      data: expenses,
      count: expenses.length,
    });

  } catch (error) {
    console.error("Error fetching expenses:", error.message);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to fetch expenses",
    });
  }
});


app.post("/update-prices", async (req, res) => {
  try {
    await initMongo();

    const payload = req.body;
    if (!payload || typeof payload !== "object") {
      return res.status(400).json({ success: false, error: "Invalid payload" });
    }

    if (Object.prototype.hasOwnProperty.call(payload, '_id')) {
      delete payload._id;
    }

    const allowed = [
      "hotelPrice",
      "restaurant",
      "transport",
      "attractions",
      "miscellaneous",
      "flights",
      "visa",
      "simOrPocketWifi",
      "travelInsurance",
    ];

    const incomingKeys = Object.keys(payload);
    const extra = incomingKeys.filter((k) => !allowed.includes(k));
    if (extra.length) {
      return res.status(400).json({ success: false, error: "Payload contains disallowed keys", keys: extra });
    }

    const result = await pricesCollection.updateOne({}, { $set: payload });

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, error: "No prices document found to update" });
    }

    return res.json({ success: true, matched: result.matchedCount, modified: result.modifiedCount });
  } catch (error) {
    console.error("Error updating prices:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/update-vietnam-prices", async (req, res) => {
  try {
    await initMongo();

    const payload = req.body;
    if (!payload || typeof payload !== "object") {
      return res.status(400).json({ success: false, error: "Invalid payload" });
    }

    if (Object.prototype.hasOwnProperty.call(payload, '_id')) {
      delete payload._id;
    }

    const allowed = [
      "hotelPrice",
      "restaurant",
      "transport",
      "attractions",
      "miscellaneous",
      'flights',
      "visaInsurance",
      "totalGround"
    ];

    const incomingKeys = Object.keys(payload);
    const extra = incomingKeys.filter((k) => !allowed.includes(k));
    if (extra.length) {
      return res.status(400).json({ success: false, error: "Payload contains disallowed keys", keys: extra });
    }

    const result = await vietnamPricesCollection.updateOne({}, { $set: payload });

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, error: "No prices document found to update" });
    }

    return res.json({ success: true, matched: result.matchedCount, modified: result.modifiedCount });
  } catch (error) {
    console.error("Error updating prices:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
});


app.listen(port, () => {
  console.log("Server running on port " + port);
  console.log("MongoDB URI configured:", process.env.MONGODB_URI ? "✓ Yes" : "✗ No");
});
