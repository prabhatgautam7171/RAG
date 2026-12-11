
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import authRoute from "./routes/auth.route.js";
import documentRoute from "./routes/document.route.js";
import chatRoute from "./routes/chat.route.js";

dotenv.config();

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
  })
);
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "ViralLens API is running!"
  });
});

app.use("/api/auth", authRoute);
app.use("/api/document", documentRoute);
app.use("/api/chat", chatRoute);

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`ViralLens API running on port ${PORT}`);
});
