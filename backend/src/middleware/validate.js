export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      const details = parsed.error.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      }));
      const err = new Error('Validation failed');
      err.status = 400;
      err.details = details;
      return next(err);
    }
    req[source] = parsed.data;
    next();
  };
}