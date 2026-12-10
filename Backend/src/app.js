import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import errorHandler from "./middleware/errorHandler.js";
import courseRoutes from "./routes/course.routes.js";
import communityRoutes from "./routes/community.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import listingAssistantRoutes from "./routes/listingAssistant.routes.js";
import sellerRoutes from "./routes/seller.routes.js";
import marketplaceRoutes from "./routes/marketplace.routes.js";
import buyRequestRoutes from "./routes/buyRequest.routes.js";
import adminMarketplaceRoutes from "./routes/adminMarketplace.routes.js";

const app = express();
app.set("trust proxy", 1);

app.use(
  cors({
    origin: (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, ""),
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

app.use("/api/courses", courseRoutes);
app.use("/api", communityRoutes);
app.use("/api/admin/ai", aiRoutes);
app.use("/api/ai", listingAssistantRoutes);
app.use("/api/seller", sellerRoutes);
app.use("/api/marketplace", marketplaceRoutes);
app.use("/api/buy-requests", buyRequestRoutes);
app.use("/api/admin/marketplace", adminMarketplaceRoutes);

app.get("/", (req, res) => {
  res.send("Rural Women Helper API is running.");
});

// JSON 404 for unknown API routes (must stay after every router, before errorHandler).
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use(errorHandler);

export default app;