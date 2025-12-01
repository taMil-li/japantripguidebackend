const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());
const port = process.env.PORT || 5000;

let pricesCollection;
let mongoClient;

const initMongo = async () => {
  if (pricesCollection) return pricesCollection;

  try {
    mongoClient = new MongoClient(process.env.MONGODB_URI);
    await mongoClient.connect();
    console.log("Connected to MongoDB successfully");

    const db = mongoClient.db(process.env.MONGODB_NAME);
    pricesCollection = db.collection("Prices");
    console.log("Retrieved prices collection from DB:", process.env.MONGODB_NAME);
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


app.listen(port, () => {
  console.log("Server running on port " + port);
  console.log("MongoDB URI configured:", process.env.MONGODB_URI ? "✓ Yes" : "✗ No");
});
