// Applied to every schema so that res.json(doc) returns clean objects with
// just our own `id` field — no Mongo internals leaking to the frontend,
// and no changes needed anywhere the API previously returned SQLite rows.
export function cleanJson(schema) {
  schema.set('toJSON', {
    transform: (_doc, ret) => {
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  });
  schema.set('toObject', {
    transform: (_doc, ret) => {
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  });
}
