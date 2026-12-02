import { ApiError } from '../utils/ApiError.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const formatted = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(
        new ApiError(
          400,
          formatted[0]?.message || 'Validation error',
          formatted
        )
      );
    }
    req[source] = result.data;
    return next();
  };
}
