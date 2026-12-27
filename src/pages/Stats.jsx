import { useHouseholdBooks } from '../hooks/useHouseholdBooks'
import { useReadingGoals } from '../hooks/useReadingGoals'
import HouseholdPage from '../components/HouseholdPage'
import Dashboard from '../components/stats/Dashboard'

export default function Stats() {
  const { members, ownerId, isMine, books, loading, error, refresh } = useHouseholdBooks()
  const readingGoals = useReadingGoals(ownerId)
  const selectedMember = members.find((m) => m.userId === ownerId)
  const selectedLabel = selectedMember?.displayName ?? selectedMember?.email

  return (
    <HouseholdPage
      title="Statistiques"
      wide
      loading={loading}
      error={error}
      emptyMessage={
        books.length === 0
          ? isMine
            ? 'Ajoute des livres à ta collection pour voir apparaître tes statistiques.'
            : `${selectedLabel} n'a pas encore de livres.`
          : null
      }
    >
      {/* la clé remet période et filtres à zéro en changeant de membre */}
      <Dashboard
        key={ownerId}
        books={books}
        isMine={isMine}
        readingGoals={readingGoals}
        refresh={refresh}
      />
    </HouseholdPage>
  )
}
