const express = require("express");
const router = express.Router();
const cloudinary = require("cloudinary").v2;
const mongoose = require("mongoose");

const Offer = require("../models/Offer");
const isAuthenticated = require("../middlewares/isAuthenticated");
const convertToBase64 = require("../utils/convertToBase64");

// config cloudinary (idéalement via .env)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});


// POST /offer/publish
router.post("/publish", isAuthenticated, async (req, res) => {
  try {
    if (!req.body.title || req.body.title.length > 50) {
      return res.status(400).json({ message: "Title is required (max 50)" });
    }
    if (!req.body.description || req.body.description.length > 500) {
      return res
        .status(400)
        .json({ message: "Description is required (max 500)" });
    }

    const price = Number(req.body.price);
    if (Number.isNaN(price) || price > 100000) {
      return res
        .status(400)
        .json({ message: "Price must be a number <= 100000" });
    }

    if (!req.files || !req.files.picture) {
      return res.status(400).json({ message: "Picture is required" });
    }

    const newOffer = new Offer({
      product_name: req.body.title,
      product_description: req.body.description,
      product_price: price,
      product_details: [
        { MARQUE: req.body.brand },
        { TAILLE: req.body.size },
        { ÉTAT: req.body.condition },
        { COULEUR: req.body.color },
        { EMPLACEMENT: req.body.city },
      ],
      owner: req.user._id,
    });

    await newOffer.save();

    const uploadResult = await cloudinary.uploader.upload(
      convertToBase64(req.files.picture),
      { folder: `vinted/offers/${newOffer._id}` }
    );

    newOffer.product_image = {
      secure_url: uploadResult.secure_url,
      public_id: uploadResult.public_id,
    };

    await newOffer.save();

    const offerWithOwner = await Offer.findById(newOffer._id).populate(
      "owner",
      "account"
    );

    return res.json(offerWithOwner);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// PUT /offer/:id (owner only)
router.put("/:id", isAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const offer = await Offer.findById(id);
    if (!offer) return res.status(404).json({ message: "Offer not found" });

    if (offer.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (req.body.title !== undefined) {
      if (req.body.title.length > 50) {
        return res.status(400).json({ message: "Title max 50" });
      }
      offer.product_name = req.body.title;
    }

    if (req.body.description !== undefined) {
      if (req.body.description.length > 500) {
        return res.status(400).json({ message: "Description max 500" });
      }
      offer.product_description = req.body.description;
    }

    if (req.body.price !== undefined) {
      const price = Number(req.body.price);
      if (Number.isNaN(price) || price > 100000) {
        return res.status(400).json({ message: "Price must be <= 100000" });
      }
      offer.product_price = price;
    }

    // Détails
    offer.product_details = [
      { MARQUE: req.body.brand ?? offer.product_details?.find((d) => d.MARQUE)?.MARQUE },
      { TAILLE: req.body.size ?? offer.product_details?.find((d) => d.TAILLE)?.TAILLE },
      { ÉTAT: req.body.condition ?? offer.product_details?.find((d) => d.ÉTAT)?.ÉTAT },
      { COULEUR: req.body.color ?? offer.product_details?.find((d) => d.COULEUR)?.COULEUR },
      { EMPLACEMENT: req.body.city ?? offer.product_details?.find((d) => d.EMPLACEMENT)?.EMPLACEMENT },
    ];

    // Image optionnelle
    if (req.files && req.files.picture) {
      const uploadResult = await cloudinary.uploader.upload(
        convertToBase64(req.files.picture),
        { folder: `vinted/offers/${offer._id}` }
      );

      offer.product_image = {
        secure_url: uploadResult.secure_url,
        public_id: uploadResult.public_id,
      };
    }

    await offer.save();

    const updatedOfferWithOwner = await Offer.findById(offer._id).populate(
      "owner",
      "account"
    );

    return res.json(updatedOfferWithOwner);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// DELETE /offer/:id (owner only)
router.delete("/:id", isAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const offer = await Offer.findById(id);
    if (!offer) return res.status(404).json({ message: "Offer not found" });

    if (offer.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (offer.product_image?.public_id) {
      await cloudinary.uploader.destroy(offer.product_image.public_id);
    }

    await Offer.findByIdAndDelete(id);
    return res.json({ message: "Offer deleted" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;