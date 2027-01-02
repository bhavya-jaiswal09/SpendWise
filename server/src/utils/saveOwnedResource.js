const mongoose = require('mongoose');
const AppError = require('./AppError');

const saveOwnedResource = async (resource, notFoundMessage) => {
  // Use the BSON owner from the scoped lookup as an additional save predicate.
  resource.$where = { user: resource.user };
  try {
    await resource.save();
  } catch (error) {
    if (error instanceof mongoose.Error.DocumentNotFoundError) {
      throw new AppError(notFoundMessage, 404);
    }
    throw error;
  }
};

module.exports = saveOwnedResource;
