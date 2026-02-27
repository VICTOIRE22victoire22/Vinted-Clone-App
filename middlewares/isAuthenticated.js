const User = require("../models/User");

module.exports = async (req, res, next) => {
  try {
    const auth = req.headers.authorization; // "Bearer xxx"

    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = auth.replace("Bearer ", "").trim();
    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await User.findOne({ token });
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};