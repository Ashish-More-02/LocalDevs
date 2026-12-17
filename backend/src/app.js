require("dotenv").config();
const express = require("express");
const { connectDB } = require("./config/db.js");
const { authRouter } = require("./routers/authRouters.js");
const {userRouter} = require("./routers/userRouter.js");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const app = express();

const PORT = process.env.PORT || 8000;

// ------------------------ MIDDLEWARE ------------------------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors({
  origin: "http://localhost:5173",   // your frontend URL; "*" is NOT allowed with credentials
  credentials: true,
}));


// ------------------------ MAIN ROUTES ------------------------

app.use("/", authRouter); // Authentication routes

app.use("/api", userRouter); // User routes

// ------------------------ ERROR HANDLING MIDDLEWARE ------------------------

// Express only calls this when an error happens (it has 4 arguments)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send("Something went wrong - Error from app.js");
});

// ------------------------ END OF FILE ------------------------

connectDB()
  .then(() => {
    console.log("Database connection successful!");
    app.listen(PORT, () => console.log("server running on port : " + PORT));
  })
  .catch((err) => {
    console.error("Error connecting to mongodb database :- " + err);
  });
