
const express =
  require("express");

const router =
  express.Router();

const authMiddleware =
  require(
    "../../middlewares/auth.middleware"
  );

const {
  addComment,
  getComments,
  deleteComment,
  toggleCommentLike,
} = require(
  "./comment.controller"
);

router.post(
  "/:id",
  authMiddleware,
  addComment
);

router.get(
  "/:id",
  getComments
);

router.put(
  "/like/:id",
  authMiddleware,
  toggleCommentLike
);

router.delete(
  "/:id",
  authMiddleware,
  deleteComment
);

module.exports =
  router;