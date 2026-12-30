const getPagination = (query = {}, defaultLimit = 100, maxLimit = 100) => {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));

    return { page, limit, skip: (page - 1) * limit };
};

const getPaginationMeta = (page, limit, totalItems) => {
    const totalPages = Math.ceil(totalItems / limit);

    return {
        currentPage: page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
    };
};

module.exports = { getPagination, getPaginationMeta };
