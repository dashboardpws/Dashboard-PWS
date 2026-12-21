import React, { useState } from 'react'
import {
  Box,
  Card,
  Group,
  Stack,
  Text,
  Title,
  Paper,
  ActionIcon,
  Code,
  TextInput,
  Switch,
  Badge,
  Textarea,
  NumberInput,
  Select,
  Checkbox,
  Divider,
} from '@mantine/core'
import { Button } from '@/components/ui/Button'
import {
  Trash2,
  Code2,
  Type,
  CheckSquare,
  ListFilter,
  Hash,
  AlignLeft,
  Eye,
} from 'lucide-react'
import { SaranWargaDropdown } from './survey/SaranWargaDropdown'
import type { SasaranSuggestion } from '@/lib/kunjungan-rumah/sasaran/warga-row'

export type FormField = {
  id: string
  component: string
  name: string
  label: string
  placeholder?: string
  required?: boolean
  options?: string
  meta?: {
    isSearchTrigger?: boolean
    targetMapping?: string
  }
}

export function FormDesigner() {
  const [fields, setFields] = useState<FormField[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [saranRows, setSaranRows] = useState<SasaranSuggestion[]>([])
  const [isBusy] = useState<boolean>(false)

  const handleAddField = (type: string, defaultLabel: string) => {
    const id = `field_${Date.now()}`
    const newField: FormField = {
      id,
      component: type,
      name: `${type.replace('-', '_')}_${fields.length + 1}`,
      label: `${defaultLabel} ${fields.length + 1}`,
      placeholder: type === 'checkbox' ? undefined : 'Ketik di sini...',
      required: false,
      options:
        type === 'select' ? 'Pilihan A, Pilihan B, Pilihan C' : undefined,
    }
    setFields((prev) => [...prev, newField])
    setSelectedId(id)
  }

  const handleRemoveField = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()

    const fieldToRemove = fields.find((f) => f.id === id)
    if (fieldToRemove) {
      setFormData((prevData) => {
        const newData = { ...prevData }
        delete newData[fieldToRemove.name]
        return newData
      })
    }

    setFields((prev) => prev.filter((f) => f.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const pilihSaran = (selectedWarga: SasaranSuggestion) => {
    setFormData((prevData) => {
      const nextData = { ...prevData }

      fields.forEach((field) => {
        const target = field.meta?.targetMapping

        if (target) {
          const key = target as keyof SasaranSuggestion

          if (key in selectedWarga) {
            const val = selectedWarga[key]
            if (val !== undefined && val !== null) {
              nextData[field.name] = val
            }
          }
        }
      })

      return nextData
    })

    setSaranRows([])
  }

  const handleUpdateProperty = <TKey extends keyof FormField>(
    key: TKey,
    value: FormField[TKey],
  ) => {
    setFields((prev) =>
      prev.map((field) => {
        if (field.id === selectedId) {
          if (
            key === 'name' &&
            typeof value === 'string' &&
            field.name !== value
          ) {
            setFormData((prevData) => {
              const newData = { ...prevData }
              if (field.name in newData) {
                newData[value] = newData[field.name]
                delete newData[field.name]
              }
              return newData
            })
          }
          return { ...field, [key]: value }
        }
        return field
      }),
    )
  }

  const handleUpdateMeta = (metaKey: string, value: any) => {
    if (!selectedField) return

    const currentMeta = selectedField.meta || {}
    const updatedMeta = {
      ...currentMeta,
      [metaKey]: value,
    }

    handleUpdateProperty('meta', updatedMeta)
  }

  const renderInteractiveComponent = (field: FormField) => {
    const parsedOptions = field.options
      ? field.options.split(',').map((opt) => opt.trim())
      : []

    switch (field.component) {
      case 'input-text':
        return (
          <TextInput
            label={field.label}
            placeholder={field.placeholder}
            withAsterisk={field.required}
            value={formData[field.name] || ''}
            onChange={(e) =>
              setFormData({ ...formData, [field.name]: e.currentTarget.value })
            }
          />
        )
      case 'textarea':
        return (
          <Textarea
            label={field.label}
            placeholder={field.placeholder}
            withAsterisk={field.required}
            value={formData[field.name] || ''}
            onChange={(e) =>
              setFormData({ ...formData, [field.name]: e.currentTarget.value })
            }
          />
        )
      case 'input-number':
        return (
          <NumberInput
            label={field.label}
            placeholder={field.placeholder}
            withAsterisk={field.required}
            value={formData[field.name] ?? ''}
            onChange={(val) => setFormData({ ...formData, [field.name]: val })}
          />
        )
      case 'select':
        return (
          <Select
            label={field.label}
            placeholder={field.placeholder}
            withAsterisk={field.required}
            data={parsedOptions}
            value={formData[field.name] || null}
            onChange={(val) => setFormData({ ...formData, [field.name]: val })}
          />
        )
      case 'checkbox':
        return (
          <Checkbox
            label={field.label}
            checked={!!formData[field.name]}
            onChange={(e) =>
              setFormData({
                ...formData,
                [field.name]: e.currentTarget.checked,
              })
            }
          />
        )
      default:
        return null
    }
  }

  const selectedField = fields.find((f) => f.id === selectedId)

  const letsFormSchema = {
    components: fields.map(({ id, options, ...rest }) => {
      if (rest.component === 'select' && options) {
        return {
          ...rest,
          options: options.split(',').map((opt) => ({
            label: opt.trim(),
            value: opt.trim().toLowerCase().replace(/\s+/g, '_'),
          })),
        }
      }
      return rest
    }),
  }

  return (
    <Box p="md" style={{ maxWidth: 1200, margin: '0 auto' }}>
      <Title order={2} mb="lg">
        Form Designer & Interactive Canvas
      </Title>

      <Group align="flex-start" gap="md">
        <Paper p="md" withBorder style={{ width: 220 }}>
          <Text fw={700} mb="sm">
            Toolbar
          </Text>
          <Stack gap="xs">
            <Button
              variant="default"
              leftSection={<Type size={16} />}
              onClick={() => handleAddField('input-text', 'Text Input')}
              fullWidth
            >
              + Text Input
            </Button>
            <Button
              variant="default"
              leftSection={<AlignLeft size={16} />}
              onClick={() => handleAddField('textarea', 'Textarea')}
              fullWidth
            >
              + Textarea
            </Button>
            <Button
              variant="default"
              leftSection={<Hash size={16} />}
              onClick={() => handleAddField('input-number', 'Number Input')}
              fullWidth
            >
              + Number
            </Button>
            <Button
              variant="default"
              leftSection={<ListFilter size={16} />}
              onClick={() => handleAddField('select', 'Dropdown Select')}
              fullWidth
            >
              + Select
            </Button>
            <Button
              variant="default"
              leftSection={<CheckSquare size={16} />}
              onClick={() => handleAddField('checkbox', 'Checkbox')}
              fullWidth
            >
              + Checkbox
            </Button>
          </Stack>
        </Paper>

        <Paper p="md" withBorder style={{ flex: 1, minHeight: 450 }}>
          <Group justify="space-between" mb="sm">
            <Text fw={700}>Interactive Canvas</Text>
            <Badge color="blue" variant="light" leftSection={<Eye size={12} />}>
              Live Preview
            </Badge>
          </Group>

          {fields.length === 0 ? (
            <Text c="dimmed" ta="center" py="xl">
              Canvas masih kosong. Tambahkan komponen dari Toolbar.
            </Text>
          ) : (
            <Stack gap="md">
              {fields.map((field, index) => {
                const isSelected = field.id === selectedId
                return (
                  <Card
                    key={field.id}
                    shadow="xs"
                    padding="md"
                    radius="md"
                    withBorder
                    style={{
                      cursor: 'pointer',
                      borderColor: isSelected
                        ? 'var(--mantine-color-blue-6)'
                        : undefined,
                      backgroundColor: isSelected
                        ? 'var(--mantine-color-blue-0)'
                        : undefined,
                    }}
                    onClick={() => setSelectedId(field.id)}
                  >
                    <Group justify="space-between" mb="xs">
                      <Group gap="xs">
                        <Badge size="xs" variant="filled">
                          #{index + 1}
                        </Badge>
                        <Text fz="xs" c="dimmed">
                          Key: <Code>{field.name}</Code>
                        </Text>
                      </Group>
                      <ActionIcon
                        color="red"
                        variant="subtle"
                        onClick={(e) => handleRemoveField(field.id, e)}
                      >
                        <Trash2 size={16} />
                      </ActionIcon>
                    </Group>

                    <Box style={{ pointerEvents: 'auto' }}>
                      {renderInteractiveComponent(field)}
                    </Box>
                  </Card>
                )
              })}
            </Stack>
          )}
        </Paper>

        <Paper p="md" withBorder style={{ width: 280 }}>
          <Text fw={700} mb="sm">
            Pengaturan Field
          </Text>
          {selectedField ? (
            <Stack gap="sm">
              <TextInput
                label="Label Field"
                value={selectedField.label}
                onChange={(e) =>
                  handleUpdateProperty('label', e.currentTarget.value)
                }
              />

              <TextInput
                label="Field Name (Key JSON)"
                value={selectedField.name}
                onChange={(e) =>
                  handleUpdateProperty('name', e.currentTarget.value)
                }
              />

              {selectedField.component !== 'checkbox' && (
                <TextInput
                  label="Placeholder"
                  value={selectedField.placeholder || ''}
                  onChange={(e) =>
                    handleUpdateProperty('placeholder', e.currentTarget.value)
                  }
                />
              )}

              {selectedField.component === 'select' && (
                <Textarea
                  label="Pilihan Dropdown (Pisah Koma)"
                  value={selectedField.options || ''}
                  onChange={(e) =>
                    handleUpdateProperty('options', e.currentTarget.value)
                  }
                  rows={3}
                />
              )}

              <Switch
                label="Wajib Diisi (Required)"
                checked={!!selectedField.required}
                onChange={(e) =>
                  handleUpdateProperty('required', e.currentTarget.checked)
                }
                mt="xs"
              />

              <Divider
                my="xs"
                label="Konfigurasi Auto-Fill"
                labelPosition="center"
              />

              <Switch
                label="Jadikan Pemicu Auto-fill Warga"
                checked={!!selectedField.meta?.isSearchTrigger}
                onChange={(e) =>
                  handleUpdateMeta('isSearchTrigger', e.currentTarget.checked)
                }
              />

              <Select
                label="Target Kolom Database"
                placeholder="Pilih target kolom..."
                data={[
                  { value: 'nik', label: 'NIK' },
                  { value: 'nama_kk', label: 'Nama Kepala Keluarga' },
                  { value: 'nama_art', label: 'Nama Anggota Keluarga' },
                  { value: 'alamat', label: 'Alamat Rumah' },
                  { value: 'rt', label: 'RT' },
                  { value: 'rw', label: 'RW' },
                  { value: 'kelurahan', label: 'Kelurahan' },
                  { value: 'kecamatan', label: 'Kecamatan' },
                ]}
                value={selectedField.meta?.targetMapping || null}
                onChange={(val) =>
                  handleUpdateMeta('targetMapping', val || undefined)
                }
                clearable
              />
            </Stack>
          ) : (
            <Text c="dimmed" fz="sm">
              Klik salah satu card di Canvas untuk mengedit propertinya.
            </Text>
          )}
        </Paper>
      </Group>

      <Group grow mt="md" align="flex-start">
        <Paper shadow="xs" p="md" withBorder style={{ flex: 1 }}>
          <Group gap="xs" mb="xs">
            <Code2 size={18} />
            <Text fw={700}>Hasil JSON Schema (LetsForm):</Text>
          </Group>
          <Code block style={{ maxHeight: 200, overflow: 'auto' }}>
            {JSON.stringify(letsFormSchema, null, 2)}
          </Code>
        </Paper>

        <Paper shadow="xs" p="md" withBorder style={{ flex: 1 }}>
          <Group gap="xs" mb="xs">
            <Eye size={18} />
            <Text fw={700}>State Form Real-time (Isi User):</Text>
          </Group>
          <Code block style={{ maxHeight: 200, overflow: 'auto' }}>
            {JSON.stringify(formData, null, 2)}
          </Code>
        </Paper>
      </Group>

      {saranRows.length > 0 && (
        <Box mt="md" style={{ position: 'relative', maxWidth: 400 }}>
          <SaranWargaDropdown
            rows={saranRows}
            busy={isBusy}
            onPilih={(row) => pilihSaran(row)}
            onTutup={() => setSaranRows([])}
          />
        </Box>
      )}
    </Box>
  )
}
