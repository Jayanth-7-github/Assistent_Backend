import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const OLLAMA_HOST = process.env.OLLAMA_HOST || "http://localhost:11434";

// Middleware
app.use(express.json());
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS?.split(",") || "*",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// API Key middleware
const validateApiKey = (req, res, next) => {
  const apiKey = req.headers.authorization?.split(" ")[1];

  if (!apiKey || apiKey !== process.env.API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  next();
};

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Check Ollama status
app.get("/api/status", async (req, res) => {
  try {
    const response = await fetch(`${OLLAMA_HOST}/api/version`);
    if (response.ok) {
      const data = await response.json();
      res.json({ status: "running", version: data.version });
    } else {
      res.status(503).json({ status: "unavailable" });
    }
  } catch (error) {
    res.status(503).json({ status: "unavailable", error: error.message });
  }
});

// List available models
app.get("/api/models", validateApiKey, async (req, res) => {
  try {
    const response = await fetch(`${OLLAMA_HOST}/api/tags`);
    if (response.ok) {
      const data = await response.json();
      res.json(data);
    } else {
      throw new Error("Failed to fetch models");
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Chat endpoint
app.post("/api/chat", validateApiKey, async (req, res) => {
  try {
    const { model, messages, options } = req.body;

    const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model || "llama2",
        messages,
        stream: false,
        ...options,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to get response from Ollama");
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something went wrong!" });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Ollama host: ${OLLAMA_HOST}`);
});
