// src/routes/api.js
const express = require("express");
const multer = require("multer");
const { uploadBuffer } = require("../services/s3Service");
const { parseCSVAndSave } = require("../services/csvService");
const { isAuthenticated } = require("../middleware/auth");
const Joi = require("joi");
const { DataRecord } = require("../models");
const cacheMiddleware = require("../middleware/cache");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});
const router = express.Router();

/* POST /api/upload
   Body: multipart/form-data -> file field name: file
*/
router.post(
  "/upload",
  isAuthenticated,
  upload.single("file"),
  async (req, res, next) => {
    try {
      const schema = Joi.object({
        file: Joi.object().required(),
      });
      const { error } = schema.validate({ file: req.file });
      if (error) return res.status(400).json({ message: error.message });
      if (!req.file.mimetype.includes("csv"))
        return res.status(400).json({ message: "Only CSV files allowed" });

      // Upload to S3
      const key = `uploads/${req.user.id}/${Date.now()}_${
        req.file.originalname
      }`;
      const s3Url = await uploadBuffer(
        process.env.S3_BUCKET_NAME,
        key,
        req.file.buffer,
        req.file.mimetype
      );

      // Parse CSV and save to DB using buffer stream
      const stream = require("streamifier").createReadStream(req.file.buffer);
      await parseCSVAndSave(req.user.id, stream);

      res.json({ message: "Uploaded and processed", s3Url });
    } catch (err) {
      next(err);
    }
  }
);

/* GET /api/data
   Query params: page, limit, sortField, sortOrder
   Cached via middleware
*/
router.get(
  "/data",
  isAuthenticated,
  cacheMiddleware(30),
  async (req, res, next) => {
    try {
      const schema = Joi.object({
        page: Joi.number().integer().min(1).default(1),
        limit: Joi.number().integer().min(1).max(100).default(20),
        sortField: Joi.string().default("createdAt"),
        sortOrder: Joi.string().valid("ASC", "DESC").default("DESC"),
      });

      const { value } = schema.validate(req.query);
      const offset = (value.page - 1) * value.limit;
      const where = { userId: req.user.id };

      const { rows, count } = await DataRecord.findAndCountAll({
        where,
        order: [[value.sortField, value.sortOrder]],
        limit: value.limit,
        offset,
      });

      res.json({
        page: value.page,
        limit: value.limit,
        total: count,
        data: rows,
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;

/**
 * @swagger
 * /api/upload:
 *   post:
 *     summary: Upload CSV file
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Uploaded and processed
 *       400:
 *         description: Validation error
 */

/**
 * @swagger
 * /api/data:
 *   get:
 *     summary: Retrieve user's parsed CSV data
 *     parameters:
 *       - name: page
 *         in: query
 *         schema:
 *           type: integer
 *       - name: limit
 *         in: query
 *         schema:
 *           type: integer
 *       - name: sortField
 *         in: query
 *         schema:
 *           type: string
 *       - name: sortOrder
 *         in: query
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of CSV data
 */
