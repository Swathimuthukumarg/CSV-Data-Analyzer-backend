'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class DataRecord extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  DataRecord.init({
    userId: DataTypes.INTEGER,
    field1: DataTypes.STRING,
    field2: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'DataRecord',
  });
  return DataRecord;
};