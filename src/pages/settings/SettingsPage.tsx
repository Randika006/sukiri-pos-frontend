import { ListLoading, LoadError } from '@/components/common/ListStates'
import { useSettings } from '@/hooks/useSettings'
import { SettingsForm } from './SettingsForm'

export function SettingsPage() {
  const settings = useSettings()

  return (
    <section className="max-w-3xl space-y-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground">Changes to rates apply to new orders. Orders already started keep theirs.</p>
      </div>
      {settings.isLoadingError ? (
        <LoadError error={settings.error} onRetry={() => settings.refetch()} />
      ) : settings.data && settings.isFetchedAfterMount ? (
        <SettingsForm
          settings={settings.data}
          reload={async () => (await settings.refetch({ throwOnError: true })).data!}
        />
      ) : (
        <ListLoading label="Loading settings…" />
      )}
    </section>
  )
}
