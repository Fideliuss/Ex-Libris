import { useCountUp } from '../../hooks/useAnimatedValues'
import { formatNumber } from './format'

export default function CountUp({ value, digits = 0 }) {
  return formatNumber(useCountUp(value), digits)
}
