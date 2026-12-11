import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
    return next(new ApiError(400, 'Please check the submitted information', details));
  }
  req.body = result.data;
  next();
};

export const validateObjectId = (...paramNames) => (req, res, next) => {
  for (const name of paramNames) {
    if (req.params[name] && !mongoose.isValidObjectId(req.params[name])) {
      return next(new ApiError(400, 'Invalid identifier'));
    }
  }
  next();
};
