import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cookieParser from "cookie-parser";
import function1 from "../importantfunction/onepagefuction.js";
import authRouter from "../routes/userAuth.js";
import problemRouter from "../routes/problemrouter.js";
import cors from 'cors'
const app = express();
app.use(cors({
  origin:'http://localhost:5173',
  credentials:true
}))
app.use(express.json());
app.use(cookieParser());
app.use("/user", authRouter);
app.use("/problem",problemRouter)

const port = process.env.PORT || 4000;

const initializeConnection = async () => {
  try {
    await function1.main();

    console.log("MongoDB and Redis connected");

    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  } catch (err) {
    console.error("DB / Redis connection error:", err);
    process.exit(1);
  }
};

initializeConnection();
