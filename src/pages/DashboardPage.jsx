import { useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import MonthSelector from '../components/MonthSelector'
import SuggestionPanel from '../components/SuggestionPanel'
import DashboardGrid from '../components/DashboardGrid'
import DragTip from '../components/DragTip'
import PullToRefresh from '../components/PullToRefresh'
import {
  BalanceCard,
  InsightsCard,
  ProjectionCard,
  RecentTransactionsCard,
  BudgetCard
} from '../components/DashboardCards'
import SavingsGoals from '../components/SavingsGoals'
import SubscriptionsWidget from '../components/SubscriptionsWidget'
import { useTransactions } from '../context/TransactionContext'
import ChartCard from '../components/ChartCard'
import { InfoModal } from '../components/InfoSystem'

export default function DashboardPage() {
  const { monthFilter, setMonthFilter } = useTransactions()

  // 👇 Stato centralizzato per tutti i modali info della Dashboard
  const [infoModal, setInfoModal] = useState(null)
  const openInfo = useCallback((info) => setInfoModal(info), [])

  return (
    <>
      <PullToRefresh>
        <div className="space-y-6">
          <MonthSelector value={monthFilter} onChange={setMonthFilter} />
          <DragTip />

          <DashboardGrid>
            <SuggestionPanel key="suggestions" id="suggestions" onInfo={openInfo} />
            <BalanceCard key="balance" id="balance" onInfo={openInfo} />
            <InsightsCard key="insights" id="insights" onInfo={openInfo} />
            <ProjectionCard key="projection" id="projection" onInfo={openInfo} />
            <RecentTransactionsCard key="recent" id="recent" onInfo={openInfo} />
            <ChartCard key="chart" id="chart" onInfo={openInfo} />
            <BudgetCard key="budget" id="budget" onInfo={openInfo} />
            <SavingsGoals key="savings" id="savings" onInfo={openInfo} />
            <SubscriptionsWidget key="subscriptions" id="subscriptions" onInfo={openInfo} />
          </DashboardGrid>
        </div>
      </PullToRefresh>

      {/* Modale info centralizzato, portaled su body */}
      {infoModal && createPortal(
        <InfoModal info={infoModal} onClose={() => setInfoModal(null)} />,
        document.body
      )}
    </>
  )
}