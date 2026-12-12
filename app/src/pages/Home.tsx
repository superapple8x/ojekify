import Comparator from './Comparator'
import { RecentOrders } from '../flows/home/RecentOrders'
import { WallOfFame } from '../flows/home/WallOfFame'

export default function Home() {
  return (
    <div className="space-y-6">
      <Comparator home />
      <div className="grid items-start gap-5 md:grid-cols-2">
        <RecentOrders />
        <WallOfFame />
      </div>
    </div>
  )
}
