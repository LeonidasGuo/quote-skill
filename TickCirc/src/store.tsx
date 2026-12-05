import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import {
  defaultBValuation,
  defaultCValuation,
  type BValuation,
  type CValuation,
} from './lib/pricing'

export type DeliveryMethod = '上门回收' | '邮寄回收'

export interface COrder {
  orderId: string
  method: DeliveryMethod
  contact: string
  phone: string
  address: string
  slot: string
  status: 'submitted' | 'settled'
}

export interface MerchantBilling {
  plan: '门店专业版'
  monthlyPrice: number
  monthlyQuota: number
  usedQuotes: number
  overageUnitPrice: number
}

export interface BIntakeRecord {
  intakeId: string
  createdAt: string
  source: '拍照 + 10 秒视频' | '手动对话录入'
  status: '已入库（内存演示）'
}

export interface MerchantDeal {
  dealId: string
  modelName: string
  price: number
  profit: number
  createdAt: string
}

interface DemoStore {
  cValuation: CValuation
  setCValuation: (value: CValuation) => void
  bValuation: BValuation
  setBValuation: (value: BValuation) => void
  cOrder: COrder | null
  setCOrder: (value: COrder | null) => void
  bIntakeRecord: BIntakeRecord | null
  setBIntakeRecord: (value: BIntakeRecord | null) => void
  billing: MerchantBilling
  consumeBQuote: () => void
  renewMembership: () => void
  deals: MerchantDeal[]
  recordBDeal: (quote: BValuation) => void
  resetDemo: () => void
}

const StoreContext = createContext<DemoStore | null>(null)
const defaultBilling: MerchantBilling = {
  plan: '门店专业版',
  monthlyPrice: 39,
  monthlyQuota: 30,
  usedQuotes: 18,
  overageUnitPrice: 1.5,
}

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [cValuation, setCValuation] = useState(defaultCValuation)
  const [bValuation, setBValuation] = useState(defaultBValuation)
  const [cOrder, setCOrder] = useState<COrder | null>(null)
  const [bIntakeRecord, setBIntakeRecord] = useState<BIntakeRecord | null>(null)
  const [billing, setBilling] = useState(defaultBilling)
  const [deals, setDeals] = useState<MerchantDeal[]>([])

  const value = useMemo<DemoStore>(() => ({
    cValuation,
    setCValuation,
    bValuation,
    setBValuation,
    cOrder,
    setCOrder,
    bIntakeRecord,
    setBIntakeRecord,
    billing,
    consumeBQuote: () => setBilling((current) => ({ ...current, usedQuotes: current.usedQuotes + 1 })),
    renewMembership: () => setBilling((current) => ({ ...current, usedQuotes: 0 })),
    deals,
    recordBDeal: (quote) => {
      const dealId = bIntakeRecord?.intakeId ?? 'DEMO-1206'
      const nextDeal = { dealId, modelName: quote.modelName, price: quote.suggestedPrice, profit: quote.profit, createdAt: '2026/12/06 10:32' }
      setDeals((current) => current.some((deal) => deal.dealId === dealId)
        ? current.map((deal) => deal.dealId === dealId ? nextDeal : deal)
        : [...current, nextDeal])
    },
    resetDemo: () => {
      setCValuation(defaultCValuation)
      setBValuation(defaultBValuation)
      setCOrder(null)
      setBIntakeRecord(null)
      setBilling(defaultBilling)
      setDeals([])
    },
  }), [cValuation, bValuation, cOrder, bIntakeRecord, billing, deals])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

// The provider and its consumer hook intentionally share one state contract.
// eslint-disable-next-line react-refresh/only-export-components
export function useDemoStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useDemoStore must be used within DemoStoreProvider')
  return store
}
