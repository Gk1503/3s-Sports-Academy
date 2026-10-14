import { ApiError } from '../utils/ApiError.js';
import { ok, created, noContent } from '../utils/respond.js';
import { buildSort, paginate, searchRegex } from '../utils/pagination.js';
import { removeImage } from '../services/storage/index.js';
import { audit } from '../services/audit.service.js';

/**
 * Generic CRUD handlers for simple content collections (programs, testimonials, facilities...).
 * Validation happens in route-level middleware; handlers read req.valid.
 */
export function createCrud({
  model,
  entity,
  searchFields = [],
  sortFields = ['createdAt', 'order'],
  defaultSort = { order: 1, createdAt: -1 },
  populate,
  imageFields = ['image'],
  publicFilter = { isPublished: true },
  publicSelect,
  buildFilter = () => ({}),
  beforeCreate = (data) => data,
}) {
  const imagesOf = (doc) => imageFields.map((f) => f.split('.').reduce((o, k) => o?.[k], doc)).filter(Boolean);

  return {
    async list(req, res) {
      const { page, limit, sort, q, ...rest } = req.valid.query;
      const filter = await buildFilter(rest, req);
      if (q && searchFields.length) filter.$or = searchFields.map((f) => ({ [f]: searchRegex(q) }));
      const { items, meta } = await paginate(model, filter, { page, limit, sort: buildSort(sort, sortFields, defaultSort), populate });
      ok(res, items, meta);
    },

    async listPublic(req, res) {
      // publicFilter is applied last so query params can never expose unpublished items.
      const filter = { ...(await buildFilter(req.valid?.query || {}, req, true)), ...publicFilter };
      let query = model.find(filter).sort(defaultSort).limit(200);
      if (populate) query = query.populate(populate);
      if (publicSelect) query = query.select(publicSelect);
      ok(res, await query.lean());
    },

    async get(req, res) {
      let query = model.findById(req.valid.params.id);
      if (populate) query = query.populate(populate);
      const doc = await query.lean();
      if (!doc) throw ApiError.notFound(`${entity} not found`);
      ok(res, doc);
    },

    async create(req, res) {
      const data = await beforeCreate({ ...req.valid.body }, req);
      const doc = await model.create(data);
      await audit(req, { action: 'create', entity, entityId: doc._id });
      created(res, doc);
    },

    async update(req, res) {
      const doc = await model.findById(req.valid.params.id);
      if (!doc) throw ApiError.notFound(`${entity} not found`);
      const before = imagesOf(doc.toObject());
      doc.set(req.valid.body);
      await doc.save();
      const after = new Set(imagesOf(doc.toObject()).map((i) => i.key));
      await Promise.all(before.filter((img) => img.key && !after.has(img.key)).map(removeImage));
      await audit(req, { action: 'update', entity, entityId: doc._id, changes: Object.keys(req.valid.body) });
      ok(res, doc);
    },

    async remove(req, res) {
      const doc = await model.findByIdAndDelete(req.valid.params.id).lean();
      if (!doc) throw ApiError.notFound(`${entity} not found`);
      await Promise.all(imagesOf(doc).map(removeImage));
      await audit(req, { action: 'delete', entity, entityId: doc._id });
      noContent(res);
    },

    /** Bulk reorder: body { ids: [...] } sets order = index. */
    async reorder(req, res) {
      const { ids } = req.valid.body;
      await model.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i + 1 } } } })));
      await audit(req, { action: 'reorder', entity });
      ok(res, { reordered: ids.length });
    },
  };
}
