// What public/licences.txt says of the maps on the site: nothing while no archive is published, and then every source they were made from.
export function mapNotices({ archives, sources }) {
  const used = new Set(archives.filter(({ address }) => address).flatMap(({ files }) => files.flatMap((file) => file.sources)))
  if (!used.size) return []
  const each = [...used].sort().map((id) => {
    const { title, licence, terms, address, wording } = sources[id]
    return `${title}\n${wording}\n${licence}: ${terms}\n${address}`
  })
  return [`The maps of real places come from these.\n\n${each.join('\n\n')}`]
}
