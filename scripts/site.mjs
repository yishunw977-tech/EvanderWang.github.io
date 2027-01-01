export function deployment(env) {
  const repo = env.GITHUB_REPOSITORY || 'yishunw977-tech/EvanderWang.github.io'
  const [owner, name] = repo.split('/')
  const host = owner.toLowerCase() + '.github.io'
  const site = env.SITE_URL || 'https://' + host
  const base =
    env.BASE_PATH ??
    (env.GITHUB_REPOSITORY && !env.SITE_URL && name.toLowerCase() !== host ? '/' + name : '/')
  return { site: new URL(site).origin, base: '/' + base.split('/').filter(Boolean).join('/'), repo }
}
