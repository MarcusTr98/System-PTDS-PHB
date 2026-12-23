export async function directoryData(repository, path) {
  if (path !== '/api/tong-quan') return { data: (await repository.list(path)).rows };
  const [counts, areas, sites, cabinets] = await repository.overview();
  return {
    counts: counts.rows[0],
    areas: areas.rows,
    sites: sites.rows,
    cabinets: cabinets.rows,
    updatedAt: new Date().toISOString(),
  };
}
