const express =
  require("express");

const router =
  express.Router();

const authMiddleware =
  require(
    "../../middlewares/auth.middleware"
  );

const {
  addToHistory,
  getHistory,
  removeFromHistory,
  clearHistory,
} = require(
  "./history.controller"
);

router.post(
  "/:id",
  authMiddleware,
  addToHistory
);

router.get(
  "/",
  authMiddleware,
  getHistory
);

router.delete(
  "/:id",
  authMiddleware,
  removeFromHistory
);

router.delete(
  "/",
  authMiddleware,
  clearHistory
);

module.exports =
  router;