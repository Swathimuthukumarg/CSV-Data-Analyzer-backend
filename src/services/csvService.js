//src/services/csvService.js
const { parse } = require("csv-parse");
const { DataRecord } = require("../models");

async function parseCSVAndSave(userId, stream) {
  return new Promise((resolve, reject) => {
    const records = [];
    const parser = parse({ columns: true, skip_empty_lines: true, trim: true });

    stream.pipe(parser);

    // Collect rows
    parser.on("data", (row) => {
      records.push({ userId, data: row });
    });

    // When parsing ends, insert in batches
    parser.on("end", async () => {
      try {
        while (records.length) {
          const batch = records.splice(0, 500); // batch size 500
          await DataRecord.bulkCreate(batch);
        }
        resolve(true);
      } catch (err) {
        reject(err);
      }
    });

    parser.on("error", (err) => reject(err));
  });
}

module.exports = { parseCSVAndSave };
