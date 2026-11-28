// Every path here gets a screenshot and an axe run. Add paths, never remove one.
export const screens: string[] = ['/', '/planner/index.html', '/?tab=help']

export function screenName(path: string): string {
  const name = path.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9]+/g, '-')
  return name === '' ? 'home' : name
}
