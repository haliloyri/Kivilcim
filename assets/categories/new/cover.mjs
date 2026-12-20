// cover(story.id, story.categoryId, story.coverUrl)
export function cover(storyId, categoryId, authorCover) {
  if (authorCover?.trim()) return authorCover.trim()
  const id = Number(categoryId)
  const key = Number.isInteger(id) && id >= 1 && id <= 10 ? String(id).padStart(2,'0') : 'genel'
  let hash = 0
  for (const c of String(storyId)) hash = (Math.imul(hash,31) + c.codePointAt(0)) >>> 0
  return new URL('./covers/'+key+'-'+(1+hash%4)+'.webp',import.meta.url).href
}
