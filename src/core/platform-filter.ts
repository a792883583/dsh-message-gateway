/** 渠道搜索条目：名称/提示/状态均按当前界面语言传入，id 作为别名可搜。 */
export interface PlatformSearchEntry {
  id: string
  name: string
  hint: string
  status: string
}

/** 大小写与全半角不敏感的多关键词 AND 搜索；空查询返回全部条目。 */
export function filterPlatforms<T extends PlatformSearchEntry>(entries: readonly T[], query: string): T[] {
  const safe = typeof query === 'string' ? query.slice(0, 64) : ''
  const terms = safe.normalize('NFKC').toLowerCase().trim().split(/\s+/).filter((term) => term !== '')
  if (terms.length === 0) return entries.slice()
  return entries.filter((entry) => {
    const haystack = `${entry.id} ${entry.name} ${entry.hint} ${entry.status}`.normalize('NFKC').toLowerCase()
    return terms.every((term) => haystack.includes(term))
  })
}
