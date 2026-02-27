const express = require("express");
const mongoose = require("mongoose");
const fileUpload = require("express-fileupload");
const cors = require("cors");
require('dotenv').config();

const app = express();

app.use(express.json());
app.use(fileUpload());
app.use(cors());

mongoose.connect(process.env.MONGODB_URI);

const signupRoutes = require("./routes/signup");
const loginRoutes = require("./routes/login");
const offerRoutes = require("./routes/offer");
const offersRoutes = require("./routes/offers");

app.use("/user", signupRoutes);
app.use("/user", loginRoutes);
app.use("/offer", offerRoutes);
app.use("/", offersRoutes);

app.all(/.*/, (req, res) => {
  res.status(404).json({ message: "This route does not exist" });
});

app.listen(process.env.PORT, () => {
  console.log("Server started");
});



