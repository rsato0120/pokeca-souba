export function onePieceShortName(name: string): string {
  return name.split('[')[0].replace(/\s+:[^\[]*$/, '').trim()
}

export function onePieceCardName(name: string): string {
  return onePieceShortName(name).replace(/\s+(?:SEC|SR|R|UC|C|L|P)(?:-[A-Z]+)?$/, '')
}
