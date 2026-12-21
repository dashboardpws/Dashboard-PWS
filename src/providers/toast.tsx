import { notifications } from '@mantine/notifications'

export function useToast(): (message: string) => void {
  return (message: string) => {
    notifications.show({
      message,
      autoClose: 2200,
      withCloseButton: false,
    })
  }
}
