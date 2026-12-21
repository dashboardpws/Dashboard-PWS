import {
  Type,
  AlignLeft,
  Hash,
  ChevronsDownUp,
  Circle,
  CheckSquare,
  Calendar,
  Clock,
  Image,
  File,
  Layout,
  User,
  Users,
  CreditCard,
  MapPin,
  Sparkles,
  GraduationCap,
  Briefcase,
  Heart,
  UserCheck,
  Hospital,
} from 'lucide-react'

export type IkonKomponen = React.ComponentType<React.SVGProps<SVGSVGElement>>

export const IKON_KOMPONEN: Record<string, IkonKomponen> = {
  text: Type,
  textarea: AlignLeft,
  number: Hash,
  select: ChevronsDownUp,
  radio: Circle,
  checkbox: CheckSquare,
  date: Calendar,
  time: Clock,
  image: Image,
  file: File,
  group: Layout,
  Hash,
  Calendar,
  Circle,
  User,
  Users,
  CreditCard,
  MapPin,
  Sparkles,
  GraduationCap,
  Briefcase,
  Heart,
  UserCheck,
  Hospital,
}

export function ikonUntuk(nama: string | undefined): IkonKomponen {
  return (nama && IKON_KOMPONEN[nama]) || Type
}
