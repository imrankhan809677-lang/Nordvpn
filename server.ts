import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json());
  app.use(cors());
  app.use(morgan("dev"));
  app.use(
    helmet({
      contentSecurityPolicy: false, // Disable for Vite dev
    })
  );

  // VPN API Endpoints (Simulated for this demo environment)
  const VPN_SERVERS = [
    { id: "us-1", country: "United States", city: "New York", ip: "104.236.164.201", flag: "🇺🇸", lat: 40.7128, lng: -74.0060 },
    { id: "uk-1", country: "United Kingdom", city: "London", ip: "178.62.90.154", flag: "🇬🇧", lat: 51.5074, lng: -0.1278 },
    { id: "nl-1", country: "Netherlands", city: "Amsterdam", ip: "188.166.126.17", flag: "🇳🇱", lat: 52.3676, lng: 4.9041 },
    { id: "de-1", country: "Germany", city: "Frankfurt", ip: "159.203.187.201", flag: "🇩🇪", lat: 50.1109, lng: 8.6821 },
    { id: "uae-1", country: "UAE", city: "Dubai", ip: "5.195.10.12", flag: "🇦🇪", lat: 25.2048, lng: 55.2708 },
  ];

  app.get("/api/servers", (req, res) => {
    // Add dynamic latency simulation
    const enhancedServers = VPN_SERVERS.map(s => ({
      ...s,
      latency: Math.floor(Math.random() * 40) + 20
    }));
    res.json(enhancedServers);
  });

  app.get("/api/ip", async (req, res) => {
    // Return the "real" user IP (mocked for demo)
    res.json({ ip: "72.14.192.1", country: "United States", city: "Mountain View" });
  });


  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
