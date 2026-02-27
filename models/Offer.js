const mongoose = require("mongoose");

const OfferSchema = new mongoose.Schema({
  product_name: { type: String, required: true, maxlength: 50 },
  product_description: { type: String, required: true, maxlength: 500 },
  product_price: { type: Number, required: true, max: 100000 },

  product_details: { type: Array },

  product_image: {
    secure_url: String,
    public_id: String,
  },

  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
});

module.exports = mongoose.model("Offer", OfferSchema);
