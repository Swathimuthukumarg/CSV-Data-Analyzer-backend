const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const User = sequelize.define(
    "User",
    {
      googleId: { type: DataTypes.STRING, unique: true },
      email: { type: DataTypes.STRING, unique: true, allowNull: false },
      name: { type: DataTypes.STRING },
    },
    { timestamps: true }
  );

  return User;
};
