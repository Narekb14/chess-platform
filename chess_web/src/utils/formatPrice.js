const armenianNumber = new Intl.NumberFormat('hy-AM')

export function formatPrice(price) {
  return `${armenianNumber.format(price)} ֏`
}
