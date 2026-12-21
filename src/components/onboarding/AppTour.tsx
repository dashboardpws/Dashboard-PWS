import { Tour } from '@mantine/core'
import type { TourLabels } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import {
  posisiLangkah,
  targetLangkah,
  TOUR_MOBILE_QUERY,
} from '@/lib/onboarding/tour'
import type { LangkahTour, PerangkatTour } from '@/lib/onboarding/tour'

const LABEL_TOUR: Partial<TourLabels> = {
  next: 'Lanjut',
  back: 'Kembali',
  skip: 'Lewati',
  close: 'Tutup',
  stepCounter: (current, total) => `${current} dari ${total}`,
}

export interface AppTourProps {
  aktif: boolean
  daftarLangkah: readonly LangkahTour[]
  langkah: number
  onLangkahChange: (langkah: number) => void
  onTutup: () => void
}

export function AppTour({
  aktif,
  daftarLangkah,
  langkah,
  onLangkahChange,
  onTutup,
}: AppTourProps) {
  const mobile = useMediaQuery(TOUR_MOBILE_QUERY, false)
  const perangkat: PerangkatTour = mobile ? 'mobile' : 'desktop'

  return (
    <Tour
      active={aktif}
      step={langkah}
      onStepChange={onLangkahChange}
      onClose={onTutup}
      labels={LABEL_TOUR}
      color="teal"
      maxWidth={340}
      spotlightPadding={6}
      closeOnOverlayClick={false}
    >
      {daftarLangkah.map((item, index) => (
        <Tour.Step
          key={`${item.title}-${index}`}
          target={targetLangkah(item.target, perangkat)}
          position={posisiLangkah(item.position, perangkat)}
          title={item.title}
        >
          {item.body}
        </Tour.Step>
      ))}
    </Tour>
  )
}
