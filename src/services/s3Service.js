// src/services/s3Service.js
const AWS = require("aws-sdk");

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

async function uploadBuffer(bucket, key, buffer, contentType = "text/csv") {
  const params = {
    Bucket: bucket,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  };
  const res = await s3.upload(params).promise();
  return res.Location;
}

module.exports = { uploadBuffer };
