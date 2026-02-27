const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const Offer = require("../models/Offer");

// GET /offers?title=&priceMin=&priceMax=&sort=&page=
router.get("/offers", async (req, res) => {
  try {
    const { title, priceMin, priceMax, sort, page } = req.query;

    // Filters
    const filters = {};

    if (title) {
      filters.product_name = new RegExp(title, "i");
    }

    if (priceMin || priceMax) {
      filters.product_price = {};
      if (priceMin !== undefined) filters.product_price.$gte = Number(priceMin);
      if (priceMax !== undefined) filters.product_price.$lte = Number(priceMax);
    }

    // Sort
    const sortObj = {};
    if (sort === "price-desc") sortObj.product_price = -1;
    else if (sort === "price-asc") sortObj.product_price = 1;

    // Pagination
    const limit = 5;
    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const skip = (currentPage - 1) * limit;

    const result = await Offer.aggregate([
      { $match: filters },
      ...(Object.keys(sortObj).length ? [{ $sort: sortObj }] : []),
      {
        $facet: {
          offers: [
            { $skip: skip },
            { $limit: limit },
            {
              $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner",
              },
            },
            { $unwind: "$owner" },
            {
              $project: {
                product_name: 1,
                product_description: 1,
                product_price: 1,
                product_details: 1,
                product_image: 1,
                // si ton User a account.username, account.avatar etc, tu récupères tout "account"
                owner: { _id: "$owner._id", account: "$owner.account" },
              },
            },
          ],
          count: [{ $count: "count" }],
        },
      },
    ]);

    const count = result?.[0]?.count?.[0]?.count ?? 0;
    const offers = result?.[0]?.offers ?? [];

    return res.json({ count, offers });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// GET /offers/:id (détail)
router.get("/offers/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const offer = await Offer.findById(id).populate("owner", "account");
    if (!offer) {
      return res.status(404).json({ message: "Offer not found" });
    }

    return res.json(offer);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;