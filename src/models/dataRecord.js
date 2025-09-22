const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const DataRecord = sequelize.define(
    "DataRecord",
    {
      userId: { type: DataTypes.INTEGER, allowNull: false },
      data: {
        // store the whole CSV row as JSONB for flexibility
        type: DataTypes.JSONB,
        allowNull: false,
      },
    },
    { timestamps: true }
  );

  return DataRecord;
};
