const cloudinary = require("cloudinary").v2;

const getCloudinaryCredentials = () => ({
  cloud_name:
    process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_NAME || "",
  api_key: process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_KEY || "",
  api_secret:
    process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_SECRET || "",
});

const configureCloudinary = () => {
  const creds = getCloudinaryCredentials();
  cloudinary.config(creds);
  return creds;
};

configureCloudinary();

module.exports = cloudinary;
module.exports.configureCloudinary = configureCloudinary;
module.exports.getCloudinaryCredentials = getCloudinaryCredentials;
