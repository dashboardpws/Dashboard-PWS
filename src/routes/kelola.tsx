import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Skeleton } from '@mantine/core'

import { useUserRegistry } from '@/hooks/petugas/use-user-registry'
import { useKunjunganRumahTemplates } from '@/hooks/kunjungan-rumah/use-kunjungan-rumah-templates'
import { AppShell } from '@/components/layout'
import { PageHeader, StatCard, Tab } from '@/components/ui'
import { requireAdmin } from '@/lib/auth/auth'
import { TABS } from '@/lib/kelola/types'
import type { KelolaTab } from '@/lib/kelola/types'
import { FormBuilderSection } from '@/components/kelola/FormBuilderSection'
import { UserSection } from '@/components/kelola/UserSection'
import { PrioritasSection } from '@/components/kelola/PrioritasSection'
import { FasilitasSection } from '@/components/kelola/FasilitasSection'
import { FORM_BUILDER_AKTIF } from '@/lib/features'

export const Route = createFileRoute('/kelola')({
  beforeLoad: requireAdmin,
  component: Kelola,
})

function Kelola() {
  const {
    pengguna,
    fasilitas,
    error: registryError,
    loading: registryLoading,
    save,
    setAktif,
    refresh: refreshRegistry,
  } = useUserRegistry()
  const {
    templates,
    error: templateError,
    loading: templateLoading,
  } = useKunjunganRumahTemplates()

  const [tab, setTab] = useState<KelolaTab>(
    FORM_BUILDER_AKTIF ? 'form-builder' : 'priority',
  )

  const activeFieldCount =
    templates.keluargaInfo.filter((f) => f.active).length +
    templates.anggota.filter((f) => f.active).length +
    templates.sanitasi.filter((f) => f.active).length +
    templates.masalah.filter((f) => f.active).length +
    Object.values(templates.sasaran).reduce(
      (a, s) => a + s.fields.filter((f) => f.active).length,
      0,
    )
  const petugasAktif = pengguna.filter(
    (p) => p.aktif && p.fasKesId !== null,
  ).length

  return (
    <AppShell>
      <PageHeader title="Kelola Aplikasi" />

      {registryError || templateError ? (
        <div className="mt-4 rounded-[8px] border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger">
          {registryError ?? templateError}
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-2 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface">
        <StatCard
          flush
          caption="Pertanyaan aktif"
          value={
            templateLoading ? (
              <Skeleton height={28} width={56} radius="sm" />
            ) : (
              activeFieldCount
            )
          }
        />
        <StatCard
          flush
          caption="Kader aktif"
          value={
            registryLoading ? (
              <Skeleton height={28} width={56} radius="sm" />
            ) : (
              petugasAktif
            )
          }
        />
      </div>

      <div
        role="tablist"
        aria-label="Menu kelola"
        className="mt-6 flex gap-1 overflow-x-auto border-b border-line"
      >
        {TABS.filter((t) => FORM_BUILDER_AKTIF || t.key !== 'form-builder').map(
          (t) => (
            <Tab
              key={t.key}
              active={tab === t.key}
              onClick={() => setTab(t.key)}
              role="tab"
              aria-selected={tab === t.key}
            >
              {t.label}
            </Tab>
          ),
        )}
      </div>

      {FORM_BUILDER_AKTIF && tab === 'form-builder' ? (
        <FormBuilderSection />
      ) : null}
      {tab === 'priority' ? <PrioritasSection /> : null}
      {tab === 'facility' ? (
        <FasilitasSection onChanged={() => void refreshRegistry()} />
      ) : null}

      {tab === 'staff' ? (
        <UserSection
          pengguna={pengguna}
          fasilitas={fasilitas}
          save={save}
          setAktif={setAktif}
        />
      ) : null}
    </AppShell>
  )
}
