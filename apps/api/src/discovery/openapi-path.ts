/** `/stocks/:ticker` as OpenAPI and the guide write it: `/stocks/{ticker}`. */
export function openApiPath(path: string): string {
  return path.replace(/:(\w+)/g, '{$1}')
}
