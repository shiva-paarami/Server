const sequelize = require("../config/db");
const { DataTypes, Model } = require("sequelize");

class Vendor extends Model {}

Vendor.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    vendor_code: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    vendor_name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    vendor_status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 1,
    },
    vendor_created_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    vendor_updated_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: "Vendor",
    tableName: "vendor_master",
    timestamps: false, // you are managing created/updated date manually
  }
);

module.exports = Vendor;
