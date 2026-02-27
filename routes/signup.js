const express = require("express");
const uid2 = require("uid2");
const SHA256 = require("crypto-js/sha256");
const encBase64 = require("crypto-js/enc-base64");

const User = require("../models/User");

const router = express.Router();

// POST /user/signup
router.post("/user/signup", async (req, res) => {
  try {
    const { username, email, password, newsletter } = req.body;

    if (!email || !password || !username) {
      return res
        .status(400)
        .json({ message: "Email, password and username are mandatory" });
    }

    const existsUser = await User.findOne({ email: req.body.email });
    if (existsUser) {
      return res.status(409).json({ message: "This email is already used" });
    }

    const salt = uid2(16);
    const token = uid2(64);
    const hash = SHA256(password + salt).toString(encBase64);

    const newUser = new User({
      email: req.body.email,
      account: {
        username: req.body.username,
      },
      newsletter: req.body.newsletter,
      token: token,
      hash: hash,
      salt: salt,
    });

    await newUser.save();

    // Réponse attendue (sans renvoyer hash/salt)
    return res.status(201).json({
      _id: newUser._id,
      token: newUser.token,
      account: newUser.account,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
