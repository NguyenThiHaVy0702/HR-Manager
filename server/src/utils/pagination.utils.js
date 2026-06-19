/**
 * Calculates pagination parameters from query string
 * @param {Object} query - Query parameters
 * @param {Object} options - Pagination options
 * @returns {Object} Pagination parameters
 */
export const getPagination = (query, options = {}) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(
    parseInt(query.limit, 10) || options.defaultLimit || 10,
    options.maxLimit || 100,
  );

  const offset = (page - 1) * limit;

  return {
    page,
    limit,
    offset,
  };
};

/**
 * Generates pagination metadata
 * @param {Object} params - Pagination parameters
 * @returns {Object} Pagination metadata
 */
/**
 * Builds cursor-based pagination query parts
 * @param {Object} params - Cursor pagination parameters
 * @param {string} params.sortBy - Column to sort by
 * @param {string} params.sortOrder - Sort direction ("asc" or "desc")
 * @param {*} params.cursor - Cursor value for the next page
 * @param {string[]} allowedColumns - Whitelist of allowed sort columns
 * @param {string} defaultColumn - Fallback column if sortBy is invalid
 * @returns {Object} { column, order, whereClause, params }
 */
export const getCursorQuery = (
  { sortBy, sortOrder = "desc", cursor = null },
  allowedColumns,
  defaultColumn = "created_at",
) => {
  const column = allowedColumns.includes(sortBy) ? sortBy : defaultColumn;
  const order = sortOrder === "asc" ? "ASC" : "DESC";
  const operator = order === "DESC" ? "<" : ">";

  const params = [];
  let whereClause = "";

  if (cursor) {
    whereClause = `WHERE ${column} ${operator} ?`;
    params.push(cursor);
  }

  return { column, order, whereClause, params };
};

/**
 * Builds cursor-based pagination metadata from query results
 * @param {Array} rows - Query results (fetched with limit + 1)
 * @param {number} limit - Page size
 * @param {string} cursorColumn - Column used as cursor
 * @param {number} total - Total row count
 * @returns {Object} { data, meta }
 */
export const getCursorMeta = (rows, limit, cursorColumn, total) => {
  const hasNext = rows.length > limit;
  const data = hasNext ? rows.slice(0, limit) : rows;
  const nextCursor = hasNext ? data[data.length - 1][cursorColumn] : null;

  return {
    data,
    meta: { total, limit, hasNext, nextCursor },
  };
};

export const getPagingMeta = ({ page, limit, total }) => {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
};
