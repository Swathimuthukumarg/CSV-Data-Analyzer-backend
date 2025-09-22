const { Sequelize } = require("sequelize");
require("dotenv").config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    dialect: "postgres",
    logging: false,
    port: process.env.DB_PORT || 5432,
  }
);

const User = require("./user")(sequelize);
const DataRecord = require("./dataRecord")(sequelize);

// Associations
User.hasMany(DataRecord, { foreignKey: "userId" });
DataRecord.belongsTo(User, { foreignKey: "userId" });

async function syncModels() {
  await sequelize.sync({ alter: true });
  console.log("DB synced");
}

module.exports = { sequelize, User, DataRecord, syncModels };
