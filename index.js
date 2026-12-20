const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");
const { connectMongodb } = require("./connection");
const { handleRedirect } = require("./controller/functions");
const { restrictToLoggedinUserOnly, checkAuth } = require("./middleware/auth");

const userRoute = require("./routes/user");
const urlRouter = require("./routes/url");
const staticRoute = require("./routes/StaticRoute");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/short-url";

// Trust proxy headers (Render, Railway, Koyeb, etc.) so req.protocol reflects https
app.set("trust proxy", 1);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.resolve("./public")));

app.set("view engine", "ejs");
app.set("views", path.resolve("./views"));

// Health check for hosting platforms
app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
});

// Public redirect route MUST come before the auth-protected /url router
// so anyone clicking a shortened link is redirected without needing to log in.
app.get("/url/:shortId", checkAuth, handleRedirect);

app.use("/url", restrictToLoggedinUserOnly, urlRouter);
app.use("/user", userRoute);
app.use("/", checkAuth, staticRoute);

// 404 handler
app.use(checkAuth, (req, res) => {
    res.status(404).render("404", {
        user: req.user || null,
        message: "The page you're looking for doesn't exist.",
    });
});

// Global error handler
app.use((err, req, res, _next) => {
    console.error("Unhandled server error:", err);
    if (res.headersSent) return;
    res.status(500).send("Internal server error. Please try again later.");
});

connectMongodb(MONGO_URL)
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Server started at http://localhost:${PORT}`);
        });
    })
    .catch(() => {
        console.error("Failed to connect to MongoDB. Make sure mongod is running.");
        process.exit(1);
    });
